import asyncio,json,websockets,sys
async def main():
    u=sys.argv[1]; text=open(sys.argv[2]).read()
    expr='(()=>{let e=document.querySelector("[contenteditable=true]");e.focus();e.innerText='+json.dumps(text,ensure_ascii=False)+';e.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText",data:null}));return e.innerText.length})()'
    async with websockets.connect(u) as w:
        await w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':expr,'returnByValue':True}}))
        print(json.loads(await w.recv()))
asyncio.run(main())
