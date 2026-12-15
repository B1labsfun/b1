// B1 SDK — usage: const b1=new B1('b1_...'); await b1.agents(); await b1.compute('inference','hello')
export class B1{
 constructor(apiKey,base='https://b1labsfun.my.id'){this.key=apiKey;this.base=base}
 async call(action,body){const r=await fetch(this.base+'/api/v1/'+action,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','x-api-key':this.key},body:body?JSON.stringify(body):undefined});const j=await r.json();if(!j.ok)throw new Error(j.error);return j.data}
 agents(){return this.call('agents')} route(input){return this.call('route',{input})}
 compute(kind,input){return this.call('compute',{kind,input})} balance(){return this.call('balance')}
}
export default B1;
