import {setTimeout} from "qjs:os"
import {assert} from "./assert.js"

// Capturing a stack trace took a reference to Error.prepareStackTrace and
// released it only when the value was callable.

async function assertCollectedAfterJob(ref) {
    gc()
    assert(ref.deref() !== undefined, true)

    await new Promise(resolve => setTimeout(resolve, 0))
    gc()
    assert(ref.deref(), undefined)
}

async function checkStackCapture(f) {
    let o = {}
    const ref = new WeakRef(o)
    Error.prepareStackTrace = o
    f()
    Error.prepareStackTrace = undefined
    o = undefined
    await assertCollectedAfterJob(ref)
}

await checkStackCapture(() => {})
await checkStackCapture(() => { new Error("x") })
await checkStackCapture(() => { try { null.x } catch {} })
await checkStackCapture(() => { Error.captureStackTrace({}) })
await checkStackCapture(() => {
    const limit = Error.stackTraceLimit
    Error.stackTraceLimit = 0
    Error.captureStackTrace({})
    Error.stackTraceLimit = limit
})

// a callable value is called, and released afterwards
{
    let calls = 0
    let f = () => {
        calls++
        return "trace"
    }
    const ref = new WeakRef(f)
    Error.prepareStackTrace = f
    assert(new Error("x").stack, "trace")
    Error.prepareStackTrace = undefined
    f = undefined
    assert(calls, 1)
    await assertCollectedAfterJob(ref)
}
