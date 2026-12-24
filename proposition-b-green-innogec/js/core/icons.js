/* Icônes d’interface, dessinées au trait sur une grille de 24 px. */
const Icons = (() => {
  const PATHS = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
    requests: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',
    clipboard: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8.5 14l2.5 2.5 4.5-5',
    orders: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    card: 'M3 6h18v12H3zM3 10h18M7 15h3',
    file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6',
    logout: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
    send: 'M21 3L10 14M21 3l-7 18-4-7-7-4z',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
    message: 'M4 5h16v11h-9l-5 4v-4H4zM8 10h8',
    check: 'M5 12.5l4.5 4.5L19 7',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    close: 'M6 6l12 12M18 6L6 18',
    flag: 'M6 21V4h12l-3 4 3 4H6',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    refresh: 'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5',
    alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5V8',
    menu: 'M4 7h16M4 12h16M4 17h16',
    chevron: 'M9 5l7 7-7 7',
    plus: 'M12 5v14M5 12h14',
    download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
    trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
    lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    type: 'M5 7V5h14v2M12 5v14M9 19h6',
    sliders: 'M4 8h9M17 8h3M15 6v4M4 16h3M11 16h9M9 14v4',
    chart: 'M5 20V12M12 20V5M19 20V9M3 20h18',
    receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  };
  const NAMESPACE = 'http://www.w3.org/2000/svg';

  function create(name) {
    const svg = document.createElementNS(NAMESPACE, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NAMESPACE, 'path');
    path.setAttribute('d', PATHS[name]);
    svg.append(path);
    return svg;
  }

  /* Complète les balises <span data-icon="nom"></span> écrites dans le HTML. */
  function hydrate(root = document) {
    root.querySelectorAll('[data-icon]').forEach((node) => {
      node.replaceWith(create(node.dataset.icon));
    });
  }

  return { create, hydrate };
})();
