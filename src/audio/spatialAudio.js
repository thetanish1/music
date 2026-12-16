// Spatial Audio DSP Engine using Web Audio API
// Includes 3D Binaural Panning, Virtual Room Acoustics / Reverb, 5-Band EQ, and Frequency Analysis

class SpatialAudioEngine {
  constructor() {
    this.ctx = null;
    this.source = null;
    this.analyser = null;
    this.panner = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.masterGain = null;
    
    // EQ Filters: 60Hz, 250Hz, 1kHz, 4kHz, 12kHz
    this.eqFilters = [];
    this.bassBoostFilter = null;

    // 8D Orbital Mode
    this.orbitActive = false;
    this.orbitAngle = 0;
    this.orbitSpeed = 0.03;
    this.orbitTimer = null;

    // Current Spatial Room
    this.activeRoom = 'hall';
    this.initialized = false;
  }

  // Initialize Web Audio graph
  init(audioElement) {
    if (this.initialized) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Analyser for 3D Visualizer & Ambient Canvas
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      // Source
      this.source = this.ctx.createMediaElementSource(audioElement);

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      // Bass Boost Filter
      this.bassBoostFilter = this.ctx.createBiquadFilter();
      this.bassBoostFilter.type = 'lowshelf';
      this.bassBoostFilter.frequency.value = 120;
      this.bassBoostFilter.gain.value = 3;

      // 5-Band Equalizer
      const freqs = [60, 250, 1000, 4000, 12000];
      const types = ['lowshelf', 'peaking', 'peaking', 'peaking', 'highshelf'];

      this.eqFilters = freqs.map((f, i) => {
        const filter = this.ctx.createBiquadFilter();
        filter.type = types[i];
        filter.frequency.value = f;
        filter.gain.value = 0;
        return filter;
      });

      // Spatial 3D Stereo Panner
      if (this.ctx.createStereoPanner) {
        this.panner = this.ctx.createStereoPanner();
      } else {
        this.panner = this.ctx.createPanner();
      }

      // Reverb / Room Acoustics
      this.reverbNode = this.ctx.createConvolver();
      this.createRoomImpulse(this.activeRoom);

      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.35; // wet mix

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.85;

      // Connect Chain:
      // Source -> BassBoost -> EQ Filters -> Panner -> Split (Dry / Reverb) -> Analyser -> Master -> Destination
      let current = this.source;
      current.connect(this.bassBoostFilter);
      current = this.bassBoostFilter;

      this.eqFilters.forEach(f => {
        current.connect(f);
        current = f;
      });

      current.connect(this.panner);

      // Split into Dry & Reverb Wet
      this.panner.connect(this.dryGain);
      this.panner.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbGain);

      this.dryGain.connect(this.analyser);
      this.reverbGain.connect(this.analyser);

      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.initialized = true;
      console.log('✨ Spatial Audio DSP Engine activated successfully');
    } catch (e) {
      console.warn('Web Audio initialization note (CORS or gesture required):', e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Create Synthetic Impulse Response for Spatial Rooms
  createRoomImpulse(roomType) {
    if (!this.ctx) return;
    this.activeRoom = roomType;

    const rate = this.ctx.sampleRate;
    let seconds = 2.0;
    let decay = 2.5;

    switch (roomType) {
      case 'studio':
        seconds = 0.8;
        decay = 4.0;
        break;
      case 'hall':
        seconds = 2.5;
        decay = 2.0;
        break;
      case 'cathedral':
        seconds = 4.5;
        decay = 1.4;
        break;
      case 'club':
        seconds = 1.8;
        decay = 2.8;
        break;
      case 'void':
        seconds = 0.1;
        decay = 10.0;
        break;
    }

    const length = rate * seconds;
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = (length - i) / length;
      const dec = Math.pow(n, decay);
      left[i] = (Math.random() * 2 - 1) * dec;
      right[i] = (Math.random() * 2 - 1) * dec;
    }

    this.reverbNode.buffer = impulse;
    if (roomType === 'void') {
      if (this.reverbGain) this.reverbGain.gain.value = 0.05;
    } else {
      if (this.reverbGain) this.reverbGain.gain.value = 0.4;
    }
  }

  // Set 5-Band EQ
  setBandGain(index, gainValue) {
    if (this.eqFilters[index]) {
      this.eqFilters[index].gain.value = gainValue;
    }
  }

  // Bass Boost
  setBassBoost(gainValue) {
    if (this.bassBoostFilter) {
      this.bassBoostFilter.gain.value = gainValue;
    }
  }

  // 8D Orbital Binaural Rotation
  toggle8DAudio(enabled) {
    this.orbitActive = enabled;
    if (this.orbitActive) {
      this.start8DOrbit();
    } else {
      this.stop8DOrbit();
      if (this.panner && this.panner.pan) {
        this.panner.pan.setValueAtTime(0, this.ctx.currentTime);
      }
    }
    return this.orbitActive;
  }

  start8DOrbit() {
    if (this.orbitTimer) clearInterval(this.orbitTimer);
    this.orbitTimer = setInterval(() => {
      if (!this.orbitActive || !this.panner || !this.ctx) return;
      this.orbitAngle += this.orbitSpeed;
      const panValue = Math.sin(this.orbitAngle);
      if (this.panner.pan) {
        this.panner.pan.setValueAtTime(panValue, this.ctx.currentTime);
      }
    }, 30);
  }

  stop8DOrbit() {
    if (this.orbitTimer) {
      clearInterval(this.orbitTimer);
      this.orbitTimer = null;
    }
  }

  // Frequency Data for Visualizers
  getFrequencyData() {
    if (!this.analyser) return new Uint8Array(64);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  // Waveform Data for Canvas
  getWaveformData() {
    if (!this.analyser) return new Uint8Array(64);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    return data;
  }

  // Average Bass Energy for Beat Detection (0.0 to 1.0)
  getBassEnergy() {
    if (!this.analyser) return 0;
    const data = this.getFrequencyData();
    // Low frequencies (first 8 bins)
    let sum = 0;
    const count = Math.min(8, data.length);
    for (let i = 0; i < count; i++) {
      sum += data[i];
    }
    return sum / (count * 255);
  }
}

export const spatialAudio = new SpatialAudioEngine();
