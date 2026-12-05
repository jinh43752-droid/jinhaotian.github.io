/* Local Cantonese audio, generated with https://github.com/rany2/edge-tts.
 * This adapter is scoped to this app, leaving the browser speech API intact.
 */
(() => {
  'use strict';
  const manifest = window.YueSpeechManifest?.entries || {};
  const native = window.speechSynthesis;
  const NativeUtterance = window.SpeechSynthesisUtterance;
  const localVoice = Object.freeze({ name: '粤语女声 · 本地音频', lang: 'yue-HK', voiceURI: 'yue-local-hiumaan', localService: true, default: true });
  const normalize = text => String(text).normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  const isCantonese = lang => /^(?:yue|zh[-_]HK)/i.test(lang || '');
  let sequence = 0;
  let active = null;
  let audio = null;
  let player;
  let message;
  let stopButton;
  let state = { status: 'idle', text: '', source: '' };

  function update(status, text = '', source = '') {
    state = { status, text, source };
    if (!player) return;
    player.hidden = status === 'idle';
    player.dataset.state = status;
    message.textContent = status === 'error' ? text : `${status === 'loading' ? '正在载入' : '粤语朗读'} · ${text}`;
    stopButton.textContent = status === 'error' ? '关闭' : '停止';
    stopButton.setAttribute('aria-label', status === 'error' ? '关闭朗读提示' : '停止粤语朗读');
  }

  function emit(utterance, name, extra = {}) {
    utterance?.[name]?.({ type: name.slice(2), utterance, ...extra });
  }

  function cancel() {
    sequence++;
    const previous = active;
    active = null;
    if (audio) {
      audio.onplaying = audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
    native?.cancel();
    update('idle');
    if (previous) emit(previous, 'onerror', { error: 'canceled' });
  }

  function speak(utterance) {
    cancel();
    const id = sequence;
    const text = String(utterance.text || '').trim();
    if (!text) return;
    active = utterance;
    const clip = isCantonese(utterance.lang || utterance.voice?.lang) ? manifest[normalize(text)] : null;
    const fail = (error, copy) => {
      if (id !== sequence || active !== utterance) return;
      active = null;
      update('error', copy);
      emit(utterance, 'onerror', { error });
    };
    if (clip) {
      update('loading', text, 'local');
      audio = new Audio(new URL(clip.src, document.baseURI).href);
      const playingAudio = audio;
      playingAudio.preload = 'auto';
      playingAudio.volume = Math.max(0, Math.min(1, utterance.volume ?? 1));
      // Built-in clips are already recorded at a clear -10% teaching pace.
      playingAudio.playbackRate = utterance.rate <= .6 ? .68 : Math.max(.75, Math.min(1.5, (utterance.rate || .8) / .8));
      playingAudio.preservesPitch = true;
      let started = false;
      playingAudio.onplaying = () => {
        if (id !== sequence || started) return;
        started = true;
        update('playing', text, 'local');
        emit(utterance, 'onstart');
      };
      playingAudio.onended = () => {
        if (id !== sequence) return;
        active = null;
        audio = null;
        update('idle');
        emit(utterance, 'onend');
      };
      playingAudio.onerror = () => fail('audio-unavailable', '朗读音频未能加载，请检查网络后重试');
      playingAudio.play().catch(error => {
        if (id !== sequence) return;
        fail(error.name === 'NotAllowedError' ? 'not-allowed' : 'audio-busy', error.name === 'NotAllowedError' ? '请点击朗读按钮以允许播放声音' : '朗读未能播放，请重新点击播放');
      });
      return;
    }
    // New/custom text can use a genuine installed voice, never a Mandarin voice
    // presented as Cantonese. Built-in course audio needs no installed voice.
    const voices = native?.getVoices() || [];
    const selected = isCantonese(utterance.lang || utterance.voice?.lang)
      ? voices.find(voice => isCantonese(voice.lang) || /cantonese|粤语|廣東話/i.test(voice.name))
      : voices.find(voice => voice.voiceURI === utterance.voice?.voiceURI) || voices.find(voice => voice.lang === utterance.lang);
    if (!selected || !NativeUtterance) {
      fail('voice-unavailable', '这段文字暂无内置音频，当前设备也未提供对应语音');
      return;
    }
    const speech = new NativeUtterance(text);
    speech.voice = selected;
    speech.lang = selected.lang;
    speech.rate = utterance.rate || .8;
    speech.volume = utterance.volume ?? 1;
    update('loading', text, 'system');
    speech.onstart = () => { if (id === sequence) { update('playing', text, 'system'); emit(utterance, 'onstart'); } };
    speech.onend = () => { if (id === sequence) { active = null; update('idle'); emit(utterance, 'onend'); } };
    speech.onerror = event => fail(event.error, '设备语音播放失败，请重新点击播放');
    native.speak(speech);
  }

  window.YueUtterance = class YueUtterance {
    constructor(text = '') { this.text = text; this.lang = 'yue-HK'; this.rate = .8; this.volume = 1; }
  };
  window.YueSpeech = {
    getVoices: () => [localVoice, ...(native?.getVoices() || [])],
    speak,
    cancel,
    get speaking() { return state.status === 'playing'; },
    get pending() { return state.status === 'loading'; },
    get state() { return { ...state }; },
  };

  function mount() {
    const phone = document.querySelector('.phone');
    if (!phone) return false;
    player = document.createElement('div');
    player.className = 'yue-voice-player';
    player.hidden = true;
    message = document.createElement('span');
    message.setAttribute('role', 'status');
    message.setAttribute('aria-live', 'polite');
    stopButton = document.createElement('button');
    stopButton.type = 'button';
    stopButton.onclick = cancel;
    player.append(message, stopButton);
    phone.append(player);
    const routeObserver = new MutationObserver(records => {
      if (records.some(record => [...record.removedNodes].some(node => node.nodeType === 1 && node.classList.contains('app-scene')))) cancel();
    });
    routeObserver.observe(phone, { childList: true });
    update(state.status, state.text, state.source);
    window.addEventListener('pagehide', () => { cancel(); routeObserver.disconnect(); }, { once: true });
    return true;
  }
  if (!mount()) {
    const bootObserver = new MutationObserver(() => { if (mount()) bootObserver.disconnect(); });
    bootObserver.observe(document.getElementById('root'), { childList: true, subtree: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
})();
