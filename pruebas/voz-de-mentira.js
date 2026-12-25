// Un reconocedor de voz falso, para probar el micrófono sin micrófono ni internet. Sale del que se hizo en Academia
// (pruebas/valida-leelo.js), donde se comparó con el de Chrome de verdad. La prueba le dicta:
//   voz.ultima.di([{ t: 'cambiarle las', f: false }])   lo que lleva oído (f: true si lo da por definitivo)
//   voz.ultima.acaba('no-speech')                       se cierra solo, con ese error o sin ninguno
//   voz.niega = 'lanza' | 'error'                       el próximo start() no deja abrir el micrófono
//   voz.sorda = true                                    stop() no contesta nunca (pasa en algunos teléfonos)
export function crearVoz() {
  const voz = { abiertas: [], paradas: 0, abortos: 0, niega: '', sorda: false };
  voz.Reconocedor = class {
    constructor() {
      Object.assign(this, { lang: '', continuous: false, interimResults: false, maxAlternatives: 1, viva: false, oido: null });
      voz.abiertas.push(this);
      voz.ultima = this;
    }
    start() {
      if (this.viva) throw new Error('InvalidStateError');
      const { niega } = voz;
      voz.niega = '';
      if (niega === 'lanza') throw new Error('NotAllowedError');
      this.viva = true;
      if (niega) setTimeout(() => this.acaba('not-allowed'), 10);
      else setTimeout(() => this.viva && this.onstart?.({}), 10);
    }
    di(lista) {
      if (!this.viva) return false;
      this.oido = lista;
      const results = lista.map(({ t, f }) => Object.assign([{ transcript: t, confidence: f ? 0.9 : 0 }], { isFinal: Boolean(f) }));
      this.onresult?.({ resultIndex: 0, results });
      return true;
    }
    acaba(error) {
      if (!this.viva) return false;
      this.viva = false;
      if (error) this.onerror?.({ error });
      this.onend?.({});
      return true;
    }
    // Como Chrome: al parar, lo que iba en borrador sale como definitivo, y después se cierra.
    stop() {
      voz.paradas++;
      if (!this.viva || voz.sorda) return;
      setTimeout(() => {
        if (!this.viva) return;
        if (this.oido?.some((x) => !x.f)) this.di(this.oido.map(({ t }) => ({ t, f: true })));
        this.acaba();
      }, 15);
    }
    abort() {
      voz.abortos++;
      if (!this.viva) return;
      this.viva = false;
      setTimeout(() => {
        this.onerror?.({ error: 'aborted' });
        this.onend?.({});
      }, 5);
    }
  };
  return voz;
}
