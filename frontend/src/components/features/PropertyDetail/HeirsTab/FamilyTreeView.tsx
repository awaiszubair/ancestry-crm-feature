import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  type Node,
  type Edge,
  type Connection,
  type NodeTypes,
  type EdgeTypes,
  type OnNodesChange,
  type OnEdgesChange,
  type NodeProps,
  type EdgeProps,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  MarkerType,
  getBezierPath,
  BaseEdge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from '@dagrejs/dagre'
import axios from 'axios'
import { API_URL } from '../../../../config'
import {
  Dialog,
  DialogContent,
} from '../../../ui/dialog'
import { ArrowDownUp, ArrowLeftRight, Save, Trash2, Loader2, Pencil, Maximize2, GripHorizontal, X } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface PersonNodeData {
  name: string
  notes: string
  isDeceased: boolean
  heirId: number | null
  isOwner: boolean
  relationship: string | null
  relationshipLabel: string | null
  age: number | null
  percentage: number | null
  [key: string]: unknown
}

interface Heir {
  id: number
  name: string
  is_deceased: boolean
  relationship?: string
  relationship_label?: string
  age?: number
  percentage?: number
}

interface FamilyTreeViewProps {
  property: any
  heirs: Heir[]
  propertyId: string | undefined
}

type PersonNode = Node<PersonNodeData, 'person'>

// ── Dagre Layout ───────────────────────────────────────────────────────────────

const NODE_WIDTH = 220
const NODE_HEIGHT = 100

function getLayoutedElements(nodes: Node[], edges: Edge[], direction: 'TB' | 'LR' = 'TB') {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 100 })

  nodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  })

  // Only use parentChild edges for layout hierarchy
  edges.forEach((edge) => {
    if (edge.type === 'parentChild') {
      g.setEdge(edge.source, edge.target)
    }
  })

  dagre.layout(g)

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = g.node(node.id)
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    }
  })

  // Position spouses next to each other
  edges.forEach((edge) => {
    if (edge.type === 'spouse') {
      const sourceNode = layoutedNodes.find((n) => n.id === edge.source)
      const targetNode = layoutedNodes.find((n) => n.id === edge.target)
      if (sourceNode && targetNode) {
        if (direction === 'TB') {
          targetNode.position = {
            x: sourceNode.position.x + NODE_WIDTH + 40,
            y: sourceNode.position.y,
          }
        } else {
          targetNode.position = {
            x: sourceNode.position.x,
            y: sourceNode.position.y + NODE_HEIGHT + 40,
          }
        }
      }
    }
  })

  // Remap edge handles based on direction
  const remappedEdges = edges.map((edge) => {
    if (edge.type === 'spouse') {
      return direction === 'TB'
        ? { ...edge, sourceHandle: 'spouse-right', targetHandle: 'spouse-left' }
        : { ...edge, sourceHandle: 'spouse-bottom', targetHandle: 'spouse-top' }
    }
    // parentChild
    return direction === 'TB'
      ? { ...edge, sourceHandle: 'pc-bottom', targetHandle: 'pc-top' }
      : { ...edge, sourceHandle: 'pc-right', targetHandle: 'pc-left' }
  })

  return { nodes: layoutedNodes, edges: remappedEdges }
}

// ── Custom Edges ──────────────────────────────────────────────────────────────

function SpouseEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style }: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      style={{
        ...style,
        strokeDasharray: '6 4',
        stroke: '#e11d48',
        strokeWidth: 2,
      }}
    />
  )
}

function ParentChildEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style }: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      style={{
        ...style,
        stroke: '#6b7280',
        strokeWidth: 2,
      }}
    />
  )
}

const edgeTypes: EdgeTypes = {
  spouse: SpouseEdge,
  parentChild: ParentChildEdge,
}

// ── Person Node Component ──────────────────────────────────────────────────────

function PersonNodeComponent({ data, selected }: NodeProps<PersonNode>) {
  const nodeData = data as unknown as PersonNodeData
  const detailParts: string[] = []
  if (nodeData.isOwner) {
    detailParts.push('Owner')
  } else {
    if (nodeData.relationshipLabel) detailParts.push(nodeData.relationshipLabel)
    else if (nodeData.relationship) detailParts.push(nodeData.relationship)
    if (nodeData.age != null) detailParts.push(`Age ${nodeData.age}`)
    if (nodeData.percentage != null) detailParts.push(`${(nodeData.percentage * 100).toFixed(1)}%`)
  }

  return (
    <div
      className={`rounded-lg shadow-md border-2 transition-colors ${
        nodeData.isOwner
          ? selected ? 'border-blue-500 bg-blue-50' : 'border-blue-300 bg-blue-50'
          : selected ? 'border-blue-500 bg-white' : 'border-gray-200 bg-white'
      }`}
      style={{ width: NODE_WIDTH, minHeight: 60 }}
    >
      {/* Colored left accent */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${
          nodeData.isOwner ? 'bg-blue-500' : nodeData.isDeceased ? 'bg-gray-400' : 'bg-green-500'
        }`}
      />

      {/* Top handles */}
      <Handle type="target" position={Position.Top} id="pc-top" className="!bg-gray-400 !w-2 !h-2" />
      <Handle type="target" position={Position.Top} id="spouse-top" className="!bg-rose-400 !w-2 !h-2 !left-[30%]" />

      <div className="px-3 py-2 pl-4">
        <div className="flex items-center gap-1">
          <span className="font-semibold text-sm text-gray-900 truncate flex-1">
            {nodeData.name || 'Unnamed'}
          </span>
          {nodeData.isDeceased && (
            <span className="text-[10px] bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full font-medium shrink-0">
              Deceased
            </span>
          )}
        </div>
        {detailParts.length > 0 && (
          <p className={`text-xs mt-0.5 truncate ${nodeData.isOwner ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>
            {detailParts.join(' · ')}
          </p>
        )}
        {nodeData.notes && (
          <p className="text-xs text-gray-400 mt-0.5 truncate italic">{nodeData.notes}</p>
        )}
      </div>

      {/* Bottom handles */}
      <Handle type="source" position={Position.Bottom} id="pc-bottom" className="!bg-gray-400 !w-2 !h-2" />
      <Handle type="source" position={Position.Bottom} id="spouse-bottom" className="!bg-rose-400 !w-2 !h-2 !left-[30%]" />
      {/* Right handles */}
      <Handle type="source" position={Position.Right} id="pc-right" className="!bg-gray-400 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} id="spouse-right" className="!bg-rose-400 !w-2 !h-2 !top-[30%]" />
      {/* Left handles */}
      <Handle type="target" position={Position.Left} id="pc-left" className="!bg-gray-400 !w-2 !h-2" />
      <Handle type="target" position={Position.Left} id="spouse-left" className="!bg-rose-400 !w-2 !h-2 !top-[30%]" />
    </div>
  )
}

function PersonNodeReadOnly({ data }: NodeProps<PersonNode>) {
  const nodeData = data as unknown as PersonNodeData
  const detailParts: string[] = []
  if (nodeData.isOwner) {
    detailParts.push('Owner')
  } else {
    if (nodeData.relationshipLabel) detailParts.push(nodeData.relationshipLabel)
    else if (nodeData.relationship) detailParts.push(nodeData.relationship)
    if (nodeData.age != null) detailParts.push(`Age ${nodeData.age}`)
    if (nodeData.percentage != null) detailParts.push(`${(nodeData.percentage * 100).toFixed(1)}%`)
  }

  return (
    <div
      className={`rounded-lg shadow-md border-2 ${
        nodeData.isOwner ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'
      }`}
      style={{ width: NODE_WIDTH, minHeight: 60 }}
    >
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${
          nodeData.isOwner ? 'bg-blue-500' : nodeData.isDeceased ? 'bg-gray-400' : 'bg-green-500'
        }`}
      />

      {/* Invisible handles — required for edge rendering */}
      <Handle type="target" position={Position.Top} id="pc-top" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0" />
      <Handle type="target" position={Position.Top} id="spouse-top" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0 !left-[30%]" />
      <Handle type="source" position={Position.Bottom} id="pc-bottom" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0" />
      <Handle type="source" position={Position.Bottom} id="spouse-bottom" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0 !left-[30%]" />
      <Handle type="source" position={Position.Right} id="pc-right" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0" />
      <Handle type="source" position={Position.Right} id="spouse-right" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0 !top-[30%]" />
      <Handle type="target" position={Position.Left} id="pc-left" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0" />
      <Handle type="target" position={Position.Left} id="spouse-left" className="!opacity-0 !w-0 !h-0 !min-w-0 !min-h-0 !border-0 !top-[30%]" />

      <div className="px-3 py-2 pl-4">
        <div className="flex items-center gap-1">
          <span className="font-semibold text-sm text-gray-900 truncate flex-1">
            {nodeData.name || 'Unnamed'}
          </span>
          {nodeData.isDeceased && (
            <span className="text-[10px] bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full font-medium shrink-0">
              Deceased
            </span>
          )}
        </div>
        {detailParts.length > 0 && (
          <p className={`text-xs mt-0.5 truncate ${nodeData.isOwner ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>
            {detailParts.join(' · ')}
          </p>
        )}
        {nodeData.notes && (
          <p className="text-xs text-gray-400 mt-0.5 truncate italic">{nodeData.notes}</p>
        )}
      </div>
    </div>
  )
}

const nodeTypes: NodeTypes = {
  person: PersonNodeComponent,
}

const nodeTypesReadOnly: NodeTypes = {
  person: PersonNodeReadOnly,
}

// ── Heir Auto-Sync Helper ──────────────────────────────────────────────────────

let nodeCounter = 0

function generateNodeId() {
  nodeCounter += 1
  return `node_${Date.now()}_${nodeCounter}`
}

const OWNER_NODE_ID = '__owner__'

function mergeHeirsIntoTree(
  heirs: Heir[],
  savedTree: { nodes: any[]; edges: any[] } | null,
  ownerName: string
): { nodes: PersonNode[]; edges: Edge[] } {
  const savedNodes: any[] = savedTree?.nodes ?? []
  const savedEdges: Edge[] = [...(savedTree?.edges ?? [])]

  // Ensure the owner root node exists
  const hasOwnerNode = savedNodes.some((n: any) => n.id === OWNER_NODE_ID || n.data?.isOwner)
  let ownerNodeId = OWNER_NODE_ID

  let updatedNodes: any[] = savedNodes.map((n: any) => {
    // Update existing owner node name
    if (n.id === OWNER_NODE_ID || n.data?.isOwner) {
      ownerNodeId = n.id
      return {
        ...n,
        type: n.type || 'person',
        data: { ...n.data, name: ownerName, isOwner: true },
      }
    }
    // Update existing heir-linked nodes with live data
    if (n.data?.heirId) {
      const heir = heirs.find((h) => h.id === n.data.heirId)
      if (heir) {
        return {
          ...n,
          type: n.type || 'person',
          data: {
            ...n.data,
            name: heir.name,
            isDeceased: heir.is_deceased,
            isOwner: false,
            relationship: heir.relationship ?? null,
            relationshipLabel: heir.relationship_label ?? null,
            age: heir.age ?? null,
            percentage: heir.percentage ?? null,
          },
        }
      }
    }
    return { ...n, type: n.type || 'person' }
  })

  // Create owner node if it doesn't exist yet
  if (!hasOwnerNode) {
    const ownerNode: PersonNode = {
      id: OWNER_NODE_ID,
      type: 'person',
      position: { x: 0, y: 0 },
      data: {
        name: ownerName,
        notes: '',
        isDeceased: true,
        heirId: null,
        isOwner: true,
        relationship: null,
        relationshipLabel: null,
        age: null,
        percentage: null,
      },
    }
    updatedNodes = [ownerNode, ...updatedNodes]
  }

  // Find heirs not yet represented in the tree
  const existingHeirIds = new Set(
    updatedNodes
      .filter((n: any) => n.data?.heirId != null)
      .map((n: any) => n.data.heirId)
  )

  const newHeirNodes: PersonNode[] = heirs
    .filter((h) => !existingHeirIds.has(h.id))
    .map((h) => ({
      id: generateNodeId(),
      type: 'person' as const,
      position: { x: 0, y: 0 },
      data: {
        name: h.name,
        notes: '',
        isDeceased: h.is_deceased,
        heirId: h.id,
        isOwner: false,
        relationship: h.relationship ?? null,
        relationshipLabel: h.relationship_label ?? null,
        age: h.age ?? null,
        percentage: h.percentage ?? null,
      },
    }))

  // Auto-connect new heir nodes to the owner with parentChild edges
  const existingEdgeTargets = new Set(savedEdges.map((e) => e.target))
  for (const heirNode of newHeirNodes) {
    if (!existingEdgeTargets.has(heirNode.id)) {
      savedEdges.push({
        id: `e${ownerNodeId}-${heirNode.id}`,
        source: ownerNodeId,
        target: heirNode.id,
        type: 'parentChild',
      })
    }
  }

  const allNodes = [...updatedNodes, ...newHeirNodes] as PersonNode[]

  // Auto-layout if all nodes are at origin (new nodes default to 0,0)
  const allAtOrigin = allNodes.length > 0 && allNodes.every(
    (n) => n.position.x === 0 && n.position.y === 0
  )

  if (allAtOrigin && allNodes.length > 0) {
    const layouted = getLayoutedElements(allNodes, savedEdges)
    return { nodes: layouted.nodes as PersonNode[], edges: layouted.edges }
  }

  // If there are new nodes at origin but existing positioned nodes, re-layout everything
  if (newHeirNodes.length > 0) {
    const layouted = getLayoutedElements(allNodes, savedEdges)
    return { nodes: layouted.nodes as PersonNode[], edges: layouted.edges }
  }

  return { nodes: allNodes, edges: savedEdges }
}

// ── Clean tree data for API ──────────────────────────────────────────────────

function cleanTreeForApi(nodes: Node[], edges: Edge[]) {
  const cleanNodes = nodes.map((n) => {
    const d = n.data as unknown as PersonNodeData
    return {
      id: n.id,
      type: n.type,
      position: n.position,
      data: {
        name: d.name,
        notes: d.notes,
        isDeceased: d.isDeceased,
        heirId: d.heirId,
        isOwner: d.isOwner,
        relationship: d.relationship,
        relationshipLabel: d.relationshipLabel,
        age: d.age,
        percentage: d.percentage,
      },
    }
  })
  const cleanEdges = edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: e.type,
    ...(e.sourceHandle ? { sourceHandle: e.sourceHandle } : {}),
    ...(e.targetHandle ? { targetHandle: e.targetHandle } : {}),
  }))
  return { nodes: cleanNodes, edges: cleanEdges }
}

// ── A. Read-Only Page View ─────────────────────────────────────────────────────

const DEFAULT_CONTAINER_HEIGHT = 400
const MIN_CONTAINER_HEIGHT = 200
const MAX_CONTAINER_HEIGHT = 1200

interface FamilyTreeReadOnlyProps {
  nodes: PersonNode[]
  edges: Edge[]
  onEditClick: () => void
  savedViewport?: { x: number; y: number; zoom: number } | null
  onViewportChange: (viewport: { x: number; y: number; zoom: number }) => void
  containerHeight: number
  onHeightChange: (height: number) => void
}

function FamilyTreeReadOnly({ nodes, edges, onEditClick, savedViewport, onViewportChange, containerHeight, onHeightChange }: FamilyTreeReadOnlyProps) {
  const [height, setHeight] = useState(containerHeight)
  const heightRef = useRef(containerHeight)
  const isResizing = useRef(false)

  // Sync if saved height changes externally
  useEffect(() => {
    if (!isResizing.current) {
      setHeight(containerHeight)
      heightRef.current = containerHeight
    }
  }, [containerHeight])

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizing.current = true
    const startY = e.clientY
    const startHeight = heightRef.current

    const handleMouseMove = (ev: MouseEvent) => {
      const delta = ev.clientY - startY
      const newHeight = Math.max(MIN_CONTAINER_HEIGHT, Math.min(MAX_CONTAINER_HEIGHT, startHeight + delta))
      heightRef.current = newHeight
      setHeight(newHeight)
    }

    const handleMouseUp = () => {
      isResizing.current = false
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      onHeightChange(heightRef.current)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [onHeightChange])

  if (nodes.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900">Family Tree</h3>
          <button
            type="button"
            onClick={onEditClick}
            className="p-1 rounded-md hover:bg-gray-100 text-gray-500"
            title="Edit Family Tree"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="text-center py-12 text-gray-500 border rounded-lg bg-gray-50">
          <p className="text-sm">No family tree yet. Click the edit icon to start.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-gray-900">Family Tree</h3>
        <button
          type="button"
          onClick={onEditClick}
          className="p-1 rounded-md hover:bg-gray-100 text-gray-500"
          title="Edit Family Tree"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="border rounded-lg bg-gray-50 relative" style={{ height }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypesReadOnly}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag={true}
          zoomOnScroll={true}
          onMoveEnd={(_, viewport) => onViewportChange(viewport)}
          {...(savedViewport
            ? { defaultViewport: savedViewport }
            : { fitView: true, fitViewOptions: { padding: 0.3 } }
          )}
          defaultEdgeOptions={{
            type: 'parentChild',
            markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
          }}
          proOptions={{ hideAttribution: true }}
        >
          <Background />
          <Controls showInteractive={false} showFitView={false}>
            <button
              type="button"
              onClick={onEditClick}
              className="react-flow__controls-button"
              title="Edit Family Tree"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </Controls>
        </ReactFlow>
        {/* Resize handle */}
        <div
          onMouseDown={handleResizeStart}
          className="absolute bottom-0 left-0 right-0 h-3 flex items-center justify-center cursor-ns-resize bg-gray-100/80 hover:bg-gray-200/80 rounded-b-lg transition-colors"
        >
          <GripHorizontal className="h-3 w-3 text-gray-400" />
        </div>
      </div>
    </div>
  )
}

// ── B. Editor Modal ────────────────────────────────────────────────────────────

interface FamilyTreeEditorModalProps {
  open: boolean
  onClose: () => void
  initialNodes: PersonNode[]
  initialEdges: Edge[]
  propertyId: string | undefined
  onSave: (tree: { nodes: any[]; edges: any[] }) => void
  savedViewport?: { x: number; y: number; zoom: number } | null
}

function FamilyTreeEditorModal({
  open,
  onClose,
  initialNodes,
  initialEdges,
  propertyId,
  onSave,
  savedViewport,
}: FamilyTreeEditorModalProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<PersonNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [saving, setSaving] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [contextMenuNodeId, setContextMenuNodeId] = useState<string | null>(null)
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null)
  const hasInitialized = useRef(false)

  // Initialize editor state when modal opens
  useEffect(() => {
    if (open && !hasInitialized.current) {
      setNodes(initialNodes)
      setEdges(initialEdges)
      hasInitialized.current = true
    }
    if (!open) {
      hasInitialized.current = false
    }
  }, [open, initialNodes, initialEdges, setNodes, setEdges])

  // Remove all connections from a node
  const handleUnlinkNode = useCallback(
    (nodeId: string) => {
      setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId))
    },
    [setEdges]
  )

  // Auto layout
  const handleAutoLayout = useCallback((direction: 'TB' | 'LR') => {
    const layouted = getLayoutedElements(nodes, edges, direction)
    setNodes(layouted.nodes as PersonNode[])
    setEdges(layouted.edges)
  }, [nodes, edges, setNodes, setEdges])

  // Connect nodes by dragging handle to handle
  const handleConnect = useCallback(
    (connection: Connection) => {
      const spouseHandles = ['spouse-right', 'spouse-left', 'spouse-bottom', 'spouse-top']
      const isSpouse =
        spouseHandles.includes(connection.sourceHandle ?? '') ||
        spouseHandles.includes(connection.targetHandle ?? '')

      const newEdge: Edge = {
        ...connection,
        id: `e${connection.source}-${connection.target}-${Date.now()}`,
        type: isSpouse ? 'spouse' : 'parentChild',
      }
      setEdges((prev) => addEdge(newEdge, prev))
    },
    [setEdges]
  )

  // Save tree
  const handleSave = useCallback(async () => {
    if (!propertyId) return
    setSaving(true)
    try {
      const cleaned = cleanTreeForApi(nodes, edges)
      // Preserve the existing viewport when saving from the modal
      const payload = savedViewport
        ? { ...cleaned, viewport: savedViewport }
        : cleaned
      await axios.put(
        `${API_URL}/properties/${propertyId}/update/`,
        { family_tree: payload },
        { withCredentials: true }
      )
      onSave(payload)
    } catch (error) {
      console.error('Error saving family tree:', error)
    } finally {
      setSaving(false)
    }
  }, [propertyId, nodes, edges, onSave, savedViewport])

  // Right-click context menu
  const handleNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: Node) => {
      event.preventDefault()
      setContextMenuNodeId(node.id)
      setContextMenuPos({ x: event.clientX, y: event.clientY })
    },
    []
  )

  // Close context menu on click elsewhere
  useEffect(() => {
    const handleClick = () => {
      setContextMenuPos(null)
      setContextMenuNodeId(null)
    }
    if (contextMenuPos) {
      window.addEventListener('click', handleClick)
      return () => window.removeEventListener('click', handleClick)
    }
  }, [contextMenuPos])

  // Handle node click to select
  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id)
  }, [])

  // Handle pane click to deselect
  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null)
  }, [])

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose() }}>
      <DialogContent
        className="max-w-6xl w-[95vw] max-h-[90vh] flex flex-col p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Edit Family Tree</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-gray-100 text-gray-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap px-5 py-2">
          <button
            type="button"
            onClick={() => handleAutoLayout('TB')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700"
            disabled={nodes.length === 0}
          >
            <ArrowDownUp className="h-4 w-4" />
            Vertical Layout
          </button>
          <button
            type="button"
            onClick={() => handleAutoLayout('LR')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700"
            disabled={nodes.length === 0}
          >
            <ArrowLeftRight className="h-4 w-4" />
            Horizontal Layout
          </button>

          {/* Selected node actions */}
          {selectedNodeId && (
            <>
              <div className="w-px h-6 bg-gray-300 mx-1" />
              <button
                type="button"
                onClick={() => handleUnlinkNode(selectedNodeId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-white border border-red-300 rounded-md hover:bg-red-50 text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Remove Connections
              </button>
            </>
          )}
        </div>

        {/* ReactFlow Canvas */}
        <div className="flex-1 min-h-0 px-5 pb-3">
          {nodes.length === 0 ? (
            <div className="h-full flex items-center justify-center border rounded-lg bg-gray-50" style={{ minHeight: 400 }}>
              <p className="text-sm text-gray-500">Add heirs to the property to build the family tree.</p>
            </div>
          ) : (
            <div className="border rounded-lg bg-gray-50" style={{ height: 'calc(90vh - 220px)', minHeight: 400 }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange as OnNodesChange<Node>}
                onEdgesChange={onEdgesChange as OnEdgesChange<Edge>}
                onConnect={handleConnect}
                onNodeClick={handleNodeClick}
                onNodeContextMenu={handleNodeContextMenu}
                onPaneClick={handlePaneClick}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                fitView
                fitViewOptions={{ padding: 0.3 }}
                defaultEdgeOptions={{
                  type: 'parentChild',
                  markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
                }}
                proOptions={{ hideAttribution: true }}
              >
                <Background />
                <Controls />
              </ReactFlow>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {/* Right-click context menu */}
        {contextMenuPos && contextMenuNodeId && (
          <div
            className="fixed z-[100] min-w-[160px] bg-white rounded-md border shadow-lg py-1"
            style={{ left: contextMenuPos.x, top: contextMenuPos.y }}
          >
            <button
              type="button"
              className="w-full px-3 py-1.5 text-sm text-left hover:bg-red-50 text-red-600 flex items-center gap-2"
              onClick={() => {
                handleUnlinkNode(contextMenuNodeId)
                setContextMenuPos(null)
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove Connections
            </button>
          </div>
        )}

      </DialogContent>
    </Dialog>
  )
}

// ── C. Exported Wrapper ────────────────────────────────────────────────────────

function getOwnerName(property: any): string {
  const raw = property?.property_owner_name_attom ||
    property?.property_owner_name_re_api ||
    'Owner'
  return raw
    .replace(/\bEstate\s+Of\b/gi, '')
    .replace(/\bDeceased\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function FamilyTreeView({ property, heirs, propertyId }: FamilyTreeViewProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [savedTree, setSavedTree] = useState<{ nodes: any[]; edges: any[]; viewport?: { x: number; y: number; zoom: number }; containerHeight?: number } | null>(
    property?.family_tree ?? null
  )
  const savedTreeRef = useRef(savedTree)
  savedTreeRef.current = savedTree
  const settingsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const ownerName = useMemo(() => getOwnerName(property), [property])

  // Keep savedTree in sync if property changes externally
  useEffect(() => {
    if (property?.family_tree) {
      setSavedTree(property.family_tree)
    }
  }, [property?.family_tree])

  // Merge heirs into the saved tree for display
  const merged = useMemo(
    () => mergeHeirsIntoTree(heirs, savedTree, ownerName),
    [heirs, savedTree, ownerName]
  )

  const savedViewport = savedTree?.viewport ?? null
  const containerHeight = savedTree?.containerHeight ?? DEFAULT_CONTAINER_HEIGHT

  const handleOpenModal = useCallback(() => {
    setModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setModalOpen(false)
  }, [])

  const handleSave = useCallback((tree: { nodes: any[]; edges: any[]; viewport?: { x: number; y: number; zoom: number } }) => {
    // Preserve containerHeight when saving from modal
    const current = savedTreeRef.current
    const treeWithSettings = current?.containerHeight
      ? { ...tree, containerHeight: current.containerHeight }
      : tree
    setSavedTree(treeWithSettings)
    setModalOpen(false)
  }, [])

  // Unified debounce-save for viewport and height changes
  const saveTreeSettings = useCallback((updates: Partial<{ viewport: { x: number; y: number; zoom: number }; containerHeight: number }>) => {
    const current = savedTreeRef.current
    const treeToSave = {
      ...(current ?? { nodes: [], edges: [] }),
      ...updates,
    }
    setSavedTree(treeToSave)

    if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current)
    settingsTimerRef.current = setTimeout(async () => {
      if (!propertyId) return
      try {
        await axios.put(
          `${API_URL}/properties/${propertyId}/update/`,
          { family_tree: treeToSave },
          { withCredentials: true }
        )
      } catch (err) {
        console.error('Error saving tree settings:', err)
      }
    }, 1000)
  }, [propertyId])

  const handleViewportChange = useCallback((viewport: { x: number; y: number; zoom: number }) => {
    saveTreeSettings({ viewport })
  }, [saveTreeSettings])

  const handleHeightChange = useCallback((height: number) => {
    saveTreeSettings({ containerHeight: height })
  }, [saveTreeSettings])

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current)
    }
  }, [])

  if (heirs.length === 0) return null

  return (
    <>
      <FamilyTreeReadOnly
        nodes={merged.nodes}
        edges={merged.edges}
        onEditClick={handleOpenModal}
        savedViewport={savedViewport}
        onViewportChange={handleViewportChange}
        containerHeight={containerHeight}
        onHeightChange={handleHeightChange}
      />
      <FamilyTreeEditorModal
        open={modalOpen}
        onClose={handleCloseModal}
        initialNodes={merged.nodes}
        initialEdges={merged.edges}
        propertyId={propertyId}
        onSave={handleSave}
        savedViewport={savedViewport}
      />
    </>
  )
}
