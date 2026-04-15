local dap = require("dap")

dap.configurations.python = {
    {
        name = "Runner",
        type = "python",
        request = "launch",
        program = vim.fn.getcwd() .. "/manage.py",
        args = {"runner",},
        envFile = vim.fn.getcwd() .. "/.env",
        noDebug = true
    }
}
