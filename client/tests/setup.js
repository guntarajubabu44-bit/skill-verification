import '@testing-library/jest-dom';
import { vi } from 'vitest';

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });

  window.scrollTo = () => {};

  // Polyfill window.crypto if not fully exposed in jsdom
  if (!window.crypto && typeof globalThis.crypto !== 'undefined') {
    window.crypto = globalThis.crypto;
  }

  // Web Speech API Mocks for Frontline Telugu Readout
  if (!window.speechSynthesis) {
    window.speechSynthesis = {
      speak: vi.fn(),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: vi.fn(() => [
        { lang: 'te-IN', name: 'Telugu India Voice' },
        { lang: 'en-IN', name: 'English India Voice' },
      ]),
    };
  }

  if (!window.SpeechSynthesisUtterance) {
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text;
      this.lang = 'te-IN';
      this.rate = 0.9;
    };
  }

  // Camera getUserMedia Mock
  if (!navigator.mediaDevices) {
    navigator.mediaDevices = {};
  }
  navigator.mediaDevices.getUserMedia = vi.fn().mockResolvedValue({
    getTracks: () => [
      {
        stop: vi.fn(),
      },
    ],
  });
}

// Canvas 2D & WebGL Mocks
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = function (type) {
    if (type === 'webgl' || type === 'experimental-webgl') {
      return {};
    }
    if (type === '2d') {
      const width = this.width || 320;
      const height = this.height || 240;
      return {
        canvas: this,
        drawImage: vi.fn(),
        getImageData: vi.fn((x, y, w, h) => {
          const size = (w || width) * (h || height) * 4;
          const data = new Uint8ClampedArray(size);
          // Default: medium brightness gray pixels
          for (let i = 0; i < size; i += 4) {
            data[i] = 120; // R
            data[i + 1] = 120; // G
            data[i + 2] = 120; // B
            data[i + 3] = 255; // A
          }
          return {
            width: w || width,
            height: h || height,
            data,
          };
        }),
      };
    }
    return null;
  };

  HTMLCanvasElement.prototype.toBlob = function (callback, mimeType) {
    if (callback) {
      const blob = new Blob(['mock-image-data'], { type: mimeType || 'image/jpeg' });
      callback(blob);
    }
  };

  HTMLCanvasElement.prototype.toDataURL = function () {
    return 'data:image/jpeg;base64,mockJpegData';
  };
}
