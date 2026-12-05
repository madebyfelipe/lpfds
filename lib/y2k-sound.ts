"use client";

/**
 * Motor de áudio Y2K 100% procedural (Web Audio API).
 * Mudo por padrão: nenhum AudioContext é criado ou ativado até o visitante
 * clicar explicitamente no botão "Som".
 */

class Y2KSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private cdPlaying = false;
  private cdTurbo = false;
  private cdTimer: number | null = null;
  private cdStep = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (next) {
      this.ensureContext();
      this.playClick(1.15);
      if (this.cdPlaying) this.startCdLoop();
    } else {
      this.stopCdLoop();
    }
    return this.enabled;
  }

  setCdState(playing: boolean, turbo: boolean): void {
    this.cdPlaying = playing;
    this.cdTurbo = turbo;
    if (playing && this.enabled) {
      this.startCdLoop();
    } else {
      this.stopCdLoop();
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainVal = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Clique curto e tátil estilo botão Aqua/Win98. */
  playClick(pitch = 1): void {
    this.tone(740 * pitch, 0.045, "triangle", 0.075, 0, 1180 * pitch);
    this.tone(1480 * pitch, 0.03, "sine", 0.035, 0.012, 920 * pitch);
  }

  /** Brilho sutil ao passar o mouse em um objeto 3D. */
  playHover(): void {
    this.tone(1046.5, 0.045, "sine", 0.025, 0, 1318.5);
  }

  /** Acorde nostálgico de boot estilo Windows 98 / Dreamcast 2002. */
  playBoot(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.tone(n, 0.42, "sine", 0.055, i * 0.09);
      this.tone(n * 0.5, 0.45, "triangle", 0.03, i * 0.09);
    });
  }

  /** Abertura de janela no mini-OS. */
  playWindowOpen(): void {
    this.tone(587.33, 0.06, "triangle", 0.05, 0);
    this.tone(880, 0.09, "sine", 0.055, 0.045);
  }

  /** Fechamento de janela no mini-OS. */
  playWindowClose(): void {
    this.tone(784, 0.055, "triangle", 0.045, 0);
    this.tone(523.25, 0.08, "sine", 0.045, 0.04);
  }

  /** Impacto suave de plástico/disquete na mesa de vidro. */
  playClack(intensity = 0.6): void {
    const vol = Math.min(0.09, Math.max(0.02, intensity * 0.07));
    this.tone(240 + intensity * 120, 0.05, "triangle", vol, 0, 95);
    this.tone(920, 0.025, "square", vol * 0.35, 0.005, 420);
  }

  /** Estouro de bolha Y2K. */
  playBubblePop(): void {
    this.tone(420, 0.075, "sine", 0.07, 0, 1480);
  }

  /** Desmagnetização (Degauss) nostálgica de monitor CRT 2002. */
  playDegauss(): void {
    this.tone(110, 0.34, "sawtooth", 0.045, 0, 52);
    this.tone(165, 0.28, "triangle", 0.04, 0.02, 74);
    this.tone(880, 0.14, "sine", 0.03, 0.06, 440);
  }

  /** Giro brilhante de estrela cromada. */
  playStarChime(): void {
    this.tone(1318.5, 0.09, "sine", 0.04, 0, 1760);
    this.tone(1760, 0.11, "triangle", 0.03, 0.04, 2093);
  }

  /** Toque curto monofônico estilo celular 2002. */
  playNokiaPing(): void {
    const melody = [
      [1318.5, 0.07],
      [1174.6, 0.07],
      [739.9, 0.11],
      [830.6, 0.12]
    ] as const;
    let offset = 0;
    for (const [f, d] of melody) {
      this.tone(f, d, "square", 0.03, offset);
      offset += d + 0.02;
    }
  }

  /** Fanfarra para easter egg Konami ou modo Turbo do CD. */
  playEasterEgg(): void {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      this.tone(f, 0.14, "triangle", 0.06, i * 0.065);
      this.tone(f * 2, 0.1, "sine", 0.028, i * 0.065);
    });
  }

  /** Loop suave Y2K liquid-drum/ambient synth para o CD giratório. */
  private startCdLoop(): void {
    this.stopCdLoop();
    if (!this.enabled || !this.cdPlaying || typeof window === "undefined") return;
    // Progressão etérea Y2K (Fm9 -> DbMaj7 -> Eb6 -> Cm7)
    const chill = [349.23, 415.3, 523.25, 622.25, 698.46, 523.25, 466.16, 392.0];
    const turbo = [523.25, 622.25, 698.46, 783.99, 1046.5, 932.33, 783.99, 698.46];
    const stepMs = this.cdTurbo ? 145 : 260;

    const tick = () => {
      if (!this.enabled || !this.cdPlaying) return;
      const scale = this.cdTurbo ? turbo : chill;
      const freq = scale[this.cdStep % scale.length];
      this.tone(freq, this.cdTurbo ? 0.15 : 0.28, "sine", 0.032, 0);
      if (this.cdStep % 4 === 0) {
        this.tone(freq * 0.25, 0.35, "triangle", 0.035, 0);
      }
      if (this.cdTurbo && this.cdStep % 2 === 1) {
        this.tone(freq * 1.5, 0.09, "triangle", 0.02, 0.02);
      }
      this.cdStep++;
    };

    tick();
    this.cdTimer = window.setInterval(tick, stepMs);
  }

  private stopCdLoop(): void {
    if (this.cdTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.cdTimer);
      this.cdTimer = null;
    }
  }
}

export const y2kSound = new Y2KSoundEngine();
