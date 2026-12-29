const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../conversa-core.js'), 'utf8');

function ambiente() {
  const messages = [], requests = [], handlers = {};
  let micRequests = 0, stop = 0, time = 0, timer, pc, audio;
  const track = {enabled:true, stop(){stop++;}};
  class Channel extends EventTarget {
    readyState = 'open';
    send(data){messages.push(JSON.parse(data));}
    close(){this.readyState='closed';this.dispatchEvent(new Event('close'));}
    receive(data){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)}));}
  }
  class Peer {
    connectionState='new';
    constructor(){pc=this;}
    createDataChannel(){this.channel=new Channel();return this.channel;}
    async createOffer(){return {sdp:'test offer'};}
    async setLocalDescription(){}
    async setRemoteDescription(){this.connectionState='connected'; this.onconnectionstatechange();}
    addTrack(){}
    close(){this.connectionState='closed';}
  }
  const window = {isSecureContext:true,addEventListener:(event, fn) => {handlers[event]=fn;}};
  vm.runInNewContext(source,{window,navigator:{mediaDevices:{getUserMedia:async()=>{micRequests++;return {getAudioTracks:()=>[track],getTracks:()=>[track]};}}},
    document:{body:{appendChild(){}},createElement:()=>audio={muted:false,srcObject:null,setAttribute(){},pause(){},remove(){}}},
    RTCPeerConnection:Peer,AbortController,Date:{now:()=>time},setTimeout:()=>0,clearTimeout(){},setInterval:fn=>{timer=fn;return 0;},clearInterval(){},
    fetch:async(url,opt)=>{requests.push({url,opt});return url.startsWith('/') ?
      {ok:true,json:async()=>({value:'test token',minutosRestantes:60})} : {ok:true,text:async()=>'test answer'};}
  });
  return {window,messages,requests,handlers,track,channel:()=>pc.channel,audio:()=>audio,stops:()=>stop,mics:()=>micRequests,
    tick(ms){time+=ms;timer();}};
}
test('ligação normal não recebe instrução de piloto nem envia contexto',async()=>{
  const a=ambiente(), c=a.window.CapyChamada({});
  assert.equal(a.mics(),0);
  assert.equal(await c.ligar({}),true);
  assert.deepEqual(a.messages,[{type:'response.create'}]);
  assert.equal(c.atualizarContexto('etapa indevida',true),false);
  c.desligar();
});
test('primeiro contexto entra antes da fala; mudança de etapa para áudio anterior',async()=>{
  const a=ambiente(), c=a.window.CapyChamada({contextoInicial:()=> 'Etapa 1'});
  assert.equal(a.mics(),0);
  assert.equal(await c.ligar({aula:'diplomacy_aula_02'}),true);
  assert.equal(JSON.parse(a.requests[0].opt.body).aula,'diplomacy_aula_02');
  assert.equal(a.messages[0].item.role,'system');
  assert.equal(a.messages[0].item.content[0].text,'Etapa 1');
  assert.equal(a.messages[1].type,'response.create');
  a.channel().receive({type:'response.created'});
  a.channel().receive({type:'output_audio_buffer.started'});
  assert.equal(c.atualizarContexto('Etapa 2',true),true);
  assert.deepEqual(a.messages.slice(-3).map(m=>m.type),['response.cancel','output_audio_buffer.clear','conversation.item.create']);
  assert.equal(a.messages.at(-1).item.content[0].text,'Etapa 2');
  assert.equal(c.pausar(true),true);
  assert.equal(a.track.enabled,false);
  assert.equal(a.audio().muted,true);
  assert.equal(c.pausar(false),true);
  assert.equal(a.track.enabled,true);
  assert.equal(a.audio().muted,false);
  a.handlers.pagehide();
  assert.equal(a.stops(),1);
  assert.equal(c.ligado(),false);
  assert.equal(c.atualizarContexto('fora da ligação',false),false);
});