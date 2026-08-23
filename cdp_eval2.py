import asyncio,json,websockets,sys
async def main():
    u=sys.argv[1]; expr=sys.argv[2]
    async with websockets.connect(u) as w:
        await w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':expr,'returnByValue':True}}))
        msg=json.loads(await w.recv())
        print(msg['result']['result'].get('value',''))
asyncio.run(main())
