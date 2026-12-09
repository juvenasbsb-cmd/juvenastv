(() => {
  const status = document.getElementById('status');
  if (!window.FIREBASE_CONFIG || window.FIREBASE_CONFIG.apiKey === 'COLOQUE_AQUI') {
    status.textContent = 'Falta conectar a configuração do seu aplicativo Web do Firebase.';
    return;
  }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), db = firebase.firestore();
  const form = document.getElementById('loginForm'), panel = document.getElementById('panel');
  auth.onAuthStateChanged(user => {
    panel.hidden = !user; form.hidden = !!user;
    if (user) { status.textContent = 'Conectado.'; loadAds(); }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    try { await auth.signInWithEmailAndPassword(email.value.trim(), password.value); }
    catch(err) { status.textContent = err.message; }
  });
  document.getElementById('logout').onclick = () => auth.signOut();
  document.getElementById('saveAd').onclick = async () => {
  const file = document.getElementById('media').files[0];
  const advertiser = document.getElementById('advertiser').value.trim();

  if (!file || !advertiser) {
    status.textContent = 'Informe o anunciante e selecione um arquivo.';
    return;
  }

  if (!['video/mp4','video/webm','image/jpeg','image/png','image/webp'].includes(file.type)) {
    status.textContent = 'Formato não permitido.';
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    status.textContent = 'Arquivo maior que 50 MB.';
    return;
  }

  try {
    status.textContent = 'Preparando envio...';

    const user = auth.currentUser;
    if (!user) throw new Error('Faça login novamente.');

    await user.getIdToken(true);

    const supabaseClient = window.supabase.createClient(
      'https://tbzilobymbxvxfbgqilm.supabase.co',
      'sb_publishable_XzG7Pnv7yNkhSjEBMLzvmw_aFJoLasb',
      {
        accessToken: async () => await auth.currentUser.getIdToken()
      }
    );

    const nomeArquivo = Date.now() + '_' +
      file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

    status.textContent = 'Enviando arquivo...';

    const { data, error } = await supabaseClient
      .storage.from('anuncios')
      .upload(nomeArquivo, file, {
        contentType: file.type,
        upsert: false
      });

    if (error) throw error;

    const { data: publicData } = supabaseClient
      .storage.from('anuncios')
      .getPublicUrl(data.path);

    await db.collection('ads').add({
      advertiser,
      url: publicData.publicUrl,
      storagePath: data.path,
      type: file.type.startsWith('video/') ? 'video' : 'image',
      duration: Math.max(3, Math.min(120,
        Number(document.getElementById('duration').value) || 10)),
      active: true,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    status.textContent = 'Anúncio cadastrado!';
    document.getElementById('media').value = '';
    loadAds();

  } catch (err) {
    status.textContent = 'Erro: ' + err.message;
  }
};
  async function loadAds() {
    const area = document.getElementById('ads'); area.textContent = 'Carregando...';
    try {
      const snap = await db.collection('ads').orderBy('createdAt','desc').get();
      area.innerHTML = '';
      snap.forEach(doc => {
        const d = doc.data(), row = document.createElement('p');
        row.textContent = `${d.advertiser || 'Anunciante'} — ${d.type} — ${d.active ? 'Ativo' : 'Pausado'} `;
        const toggle = document.createElement('button'); toggle.textContent = d.active ? 'Pausar' : 'Ativar';
        toggle.onclick = async () => { await doc.ref.update({active: !d.active}); loadAds(); };
        const del = document.createElement('button'); del.textContent = 'Excluir';
        del.onclick = async () => { if(confirm('Excluir este anúncio?')) { await doc.ref.delete(); loadAds(); } };
        row.append(toggle, del); area.append(row);
      });
    } catch(err) { area.textContent = err.message; }
  }
})();
