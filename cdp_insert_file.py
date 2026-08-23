import asyncio,json,websockets,sys
async def main():
    u=sys.argv[1]; text=open(sys.argv[2]).read()
    async with websockets.connect(u) as w:
        n=0
        async def send(method,params):
            nonlocal n
            n+=1; await w.send(json.dumps({'id':n,'method':method,'params':params})); return json.loads(await w.recv())
        await send('Runtime.evaluate',{'expression':'document.querySelector("[role=dialog] [role=textbox]").focus()'})
        await send('Input.dispatchKeyEvent',{'type':'keyDown','modifiers':2,'key':'a','code':'KeyA','windowsVirtualKeyCode':65,'nativeVirtualKeyCode':65})
        await send('Input.dispatchKeyEvent',{'type':'keyUp','modifiers':2,'key':'a','code':'KeyA','windowsVirtualKeyCode':65,'nativeVirtualKeyCode':65})
        r=await send('Input.insertText',{'text':text})
        print(r)
asyncio.run(main())
