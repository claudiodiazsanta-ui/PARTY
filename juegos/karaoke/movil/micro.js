/* Recoge el sonido del micrófono en su propio hilo y lo pasa en trozos con su hora exacta */
class Micro extends AudioWorkletProcessor{
 constructor(){super();this.b=new Float32Array(1024);this.n=0;this.t=0}
 process(e){const c=e[0]&&e[0][0];if(!c)return true;if(!this.n)this.t=currentFrame;for(let i=0;i<c.length;i++){this.b[this.n++]=c[i];if(this.n===1024){this.port.postMessage({f:this.t,b:this.b});this.b=new Float32Array(1024);this.n=0;this.t=currentFrame+i+1}}return true}
}
registerProcessor('micro',Micro);
