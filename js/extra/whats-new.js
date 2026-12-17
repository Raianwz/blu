(() => {
  // Add each announcement at the top with a new, stable ID.
  const announcements = [
    ['christmas-1', '🎄', 'Novo', 'Temas sazonais', 'Ative o Tema de Natal em Configurações. Escolha entre cinco estilos e descubra o que acontece ao copiar um botão no estilo Árvore de Natal.'],
    ['history-1', '🔍', 'Novo', 'Histórico de pesquisas', 'Volte às buscas recentes pelo campo de pesquisa.'],
    ['export-1', '📦', 'Novo', 'Exportação personalizada', 'Escolha o que incluir na exportação. Para guardar uma cópia completa, use Exportar Backup.'],
    ['icons-2', '🎨', 'Atualização', 'Ícones nas seções', 'Agora você também pode personalizar os ícones das seções. Habilite Ícones dos botões, Visual Novo/Clássico e Ícones das seções.']
  ];

  function load({ getSetting, setSetting, settingsKey, openAboutExtrasModal }) {
    const bell = document.createElement('button');
    bell.id = 'extrasNewsBell';
    bell.type = 'button';
    bell.setAttribute('aria-haspopup', 'dialog');
    bell.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21a3 3 0 0 0 4 0"/></svg>';
    const dialog = document.createElement('dialog');
    dialog.className = 'modal extras-news';
    dialog.setAttribute('aria-labelledby', 'extrasNewsTitle');
    dialog.innerHTML = `
      <h2 id="extrasNewsTitle">Novidades dos Extras</h2>
      <div class="extras-news-list"></div>
      <form method="dialog" class="modal-footer">
        <button type="button" class="mbtn ghost">Gerenciar Extras</button>
        <button class="mbtn primary" autofocus>Entendi</button>
      </form>`;
    const list = dialog.querySelector('.extras-news-list');
    function seen() {
      const ids = getSetting('extrasNewsSeen', []);
      return new Set(Array.isArray(ids) ? ids : []);
    }
    function refresh() {
      const read = seen();
      const unread = announcements.filter(([id]) => !read.has(id)).length;
      bell.classList.toggle('unread', unread > 0);
      bell.title = unread ? 'Novidades dos Extras — ' + unread + ' por ler' : 'Novidades dos Extras';
      bell.setAttribute('aria-label', bell.title);
    }
    bell.onclick = () => {
      document.getElementById('menuOverlay').classList.remove('open');
      const read = seen();
      list.replaceChildren(...announcements.map(([id, icon, type, title, description]) => {
        const item = document.createElement('article');
        item.innerHTML = '<span aria-hidden="true"></span><header><small></small><h3></h3></header><p></p>';
        item.querySelector('span').textContent = icon;
        item.classList.toggle('is-new', type === 'Novo');
        item.querySelector('small').textContent = type;
        if (!read.has(id)) item.querySelector('header').append('Não lido');
        item.querySelector('h3').textContent = title;
        item.querySelector('p').textContent = description;
        return item;
      }));
      dialog.showModal();
      dialog.scrollTop = 0;
      setSetting('extrasNewsSeen', announcements.map(([id]) => id));
      refresh();
    };
    dialog.querySelector('.ghost').onclick = () => {
      dialog.close();
      openAboutExtrasModal();
    };
    dialog.addEventListener('keydown', event => event.stopPropagation());
    window.addEventListener('storage', event => {
      if (event.key === settingsKey || event.key === null) refresh();
    });
    refresh();
    if (bell.classList.contains('unread') && !['BluePopOut', 'BluePopout'].includes(window.name)) {
      bell.classList.add('ring');
      bell.addEventListener('animationend', () => bell.classList.remove('ring'), { once: true });
    }
    document.getElementById('hamburger').after(bell);
    document.body.append(dialog);
    return { refresh };
  }

  window.BluExtras.register('whats-new', { load });
})();
