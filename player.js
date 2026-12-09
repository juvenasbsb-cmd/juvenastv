(() => {
  const screen = document.getElementById('screen');
  if (!window.FIREBASE_CONFIG || window.FIREBASE_CONFIG.apiKey === 'COLOQUE_AQUI') {
    screen.textContent = 'Configure primeiro o Firebase em firebase-config.js.'; return;
  }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const db = firebase.firestore();
  let ads = [], index = 0, timer;
  function showNext() {
    clearTimeout(timer); if (!ads.length) { screen.textContent = 'Aguardando anúncios ativos...'; return; }
    const ad = ads[index % ads.length]; index++;
    screen.innerHTML = '';
    if (ad.type === 'video') {
      const v = document.createElement('video'); v.src = ad.url; v.autoplay = true; v.muted = true;
      v.playsInline = true; v.controls = false; v.onended = showNext;
      v.onerror = () => { timer = setTimeout(showNext, 1500); }; screen.append(v);
      v.play().catch(() => { screen.textContent = 'Toque na tela uma vez para iniciar a reprodução sem som.'; screen.onclick = () => { screen.onclick = null; showNext(); }; });
    } else {
      const img = document.createElement('img'); img.src = ad.url; img.alt = 'Publicidade'; screen.append(img);
      timer = setTimeout(showNext, Math.max(3, Math.min(120, Number(ad.duration) || 10)) * 1000);
    }
  }
  db.collection('ads').where('active','==',true).onSnapshot(s => { ads = s.docs.map(d => d.data()); index = 0; showNext(); },
    err => { screen.textContent = 'Não foi possível carregar os anúncios: ' + err.message; });
})();
