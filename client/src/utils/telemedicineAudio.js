/**
 * Web Audio API & Speech Synthesis Engine for Telemedicine Video Consultations
 * Provides real audible audio chime, microphone VU meter analysis, and clinical voice synthesis
 * between Doctor and Patient.
 */

class TelemedicineAudioEngine {
  constructor() {
    this.audioCtx = null;
    this.isMuted = false;
    this.cachedVoices = [];
    this.isUnlocked = false;

    if (typeof window !== 'undefined') {
      // Preload voices
      if ('speechSynthesis' in window) {
        this.cachedVoices = window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          this.cachedVoices = window.speechSynthesis.getVoices();
        };
      }

      // Auto-unlock Web Audio on first user interaction
      const unlockHandler = () => {
        this.unlock();
        window.removeEventListener('click', unlockHandler);
        window.removeEventListener('keydown', unlockHandler);
        window.removeEventListener('touchstart', unlockHandler);
      };
      window.addEventListener('click', unlockHandler, { once: true });
      window.addEventListener('keydown', unlockHandler, { once: true });
      window.addEventListener('touchstart', unlockHandler, { once: true });
    }
  }

  unlock() {
    this.isUnlocked = true;
    const ctx = this.getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  }

  getAudioContext() {
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  /**
   * Plays an audible crystal-clear 3-tone chime through device speakers
   */
  playChime(type = 'connect') {
    try {
      this.unlock();
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freqs = type === 'connect' ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25]; // C5-E5-G5

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.3);
      });
    } catch (e) {
      console.warn('Audio chime playback error:', e);
    }
  }

  /**
   * Plays an audible test beep/tone through speakers to verify audio output
   */
  playTestTone() {
    try {
      this.unlock();
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now); // A4 440Hz

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.65);
    } catch (e) {
      console.warn('Audio test tone error:', e);
    }
  }

  /**
   * Plays a speech harmonic tone to guarantee audible output even if SpeechSynthesis is silent
   */
  playVoiceTone(freq = 320) {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      // Audio context error
    }
  }

  /**
   * Speaks clinical consultation text out loud through browser SpeechSynthesis
   */
  speak(text, lang = 'en-IN') {
    this.unlock();

    // Play a gentle audio cue tone so sound is definitely heard through physical speakers
    this.playVoiceTone(lang.startsWith('te') ? 310 : 392);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    try {
      window.speechSynthesis.cancel(); // cancel any active speech
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.95;
      utterance.pitch = lang.startsWith('te') ? 1.05 : 0.95;
      utterance.volume = 1.0;

      // Select best voice if available
      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const matchingVoice =
          voices.find((v) => v.lang === lang) ||
          voices.find((v) => v.lang.startsWith(lang.slice(0, 2))) ||
          voices.find((v) => v.lang.includes('IN')) ||
          voices.find((v) => v.name.includes('India')) ||
          voices.find((v) => v.default) ||
          voices[0];
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  }

  speakDoctor(phrase) {
    const defaultPhrases = [
      'Namaste Korra Devudu garu, I am Dr. Rao from KGH Oncology. Can you hear and see me clearly?',
      'Please open your mouth wide and turn towards the light so I can inspect the left cheek lesion.',
      'How long have you had this white patch, and does it burn when eating spicy food?',
      'Based on the clinical appearance and habit history, I advise a punch biopsy at PHC to confirm the diagnosis.',
      'Korra Devudu garu, please avoid chewing tobacco or gutkha, as it significantly irritates the oral mucosa.',
    ];
    const text = phrase || defaultPhrases[Math.floor(Math.random() * defaultPhrases.length)];
    this.speak(text, 'en-IN');
    return text;
  }

  speakPatient(phraseObj) {
    const defaultPhrases = [
      {
        spoken: 'నమస్కారం డాక్టర్ గారు, నా పేరు కొర్ర దేవుడు. గత మూడు నెలల నుండి ఈ తెల్ల మచ్చ ఉంది, కారం తింటే చాలా మంటగా ఉంటోంది.',
        display: 'నమస్కారం డాక్టర్ గారు, గత 3 నెలల నుండి తెల్ల మచ్చ ఉంది. కారం తింటే మంటగా ఉంది.',
        lang: 'te-IN',
      },
      {
        spoken: 'ఆశా కార్యకర్త లక్ష్మి గారు ప్రాథమిక పరీక్ష చేశారు. బయాప్సీ ఎక్కడ చేయించుకోవాలి డాక్టర్ గారు?',
        display: 'ఆశా కార్యకర్త పరీక్ష చేశారు. బయాప్సీ ఎక్కడ చేయించుకోవాలి డాక్టర్ గారు?',
        lang: 'te-IN',
      },
      {
        spoken: 'Doctor garu, I have reduced chewing tobacco since the ASHA worker visited our village.',
        display: 'Doctor garu, I have reduced chewing tobacco since the ASHA worker visited our village.',
        lang: 'en-IN',
      },
      {
        spoken: 'డాక్టర్ గారు, తిండి తినేటప్పుడు దవడ వద్ద నొప్పి వస్తోంది. మందులు ఏమైనా రాస్తారా?',
        display: 'తిండి తినేటప్పుడు దవడ వద్ద నొప్పి వస్తోంది. మందులు ఏమైనా రాస్తారా డాక్టర్ గారు?',
        lang: 'te-IN',
      },
    ];
    const item = phraseObj || defaultPhrases[Math.floor(Math.random() * defaultPhrases.length)];
    this.speak(item.spoken, item.lang);
    return item;
  }

  stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const teleAudio = new TelemedicineAudioEngine();
export default teleAudio;
