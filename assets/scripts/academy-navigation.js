/* Shared across public outlines and signed-in learner pages. */
(() => {
  'use strict';
  const mount = document.querySelector('[data-academy-navigation]');
  if (!mount) return;
  const isPublic = mount.dataset.academyAudience === "visitor";
  const learnerGroups = [
    ["My Learning", "account.html", [
      ["My Learning", "account.html"],
      ["Learning Progress", "account.html#course-progress-heading"],
      ["Certificates", "certificate.html"],
      ["Career Roadmap", "career-setup.html"]
    ]],
    ["Explore Courses", "/index.html#zaDiscoverCards", [
      ["Course Previews", "preview.html"],
      ["Data Analysis", "/courses/introduction.html"],
      ["Excel", "/courses/excel.html"],
      ["SQL", "/courses/sql.html"],
      ["Power BI", "/courses/powerbi.html"],
      ["Tableau", "/courses/tableau.html"],
      ["Power Query", "/courses/powerquery.html"],
      ["Statistics", "/courses/statistics.html"],
      ["Python", "/courses/python.html"],
      ["AI for Data Analysis", "/courses/ai.html"]
    ]],
    ["Practice Hub", "practice-hub.html", [
      ["Practice Arena", "practice.html"],
      ["Quizzes &amp; Assessments", "quiz.html"],
      ["Capstone Projects", "capstone.html"],
      ["Capstone Guide", "capstone-guide.html"]
    ]],
    ["AI Tutor", "tutor.html", [
      ["AI Tutor Workspace", "tutor.html"],
      ["Learning Coach", "learning-coach.html"]
    ]],
    ["Study Tools", "study-tools.html", [
      ["Study Tools Overview", "study-tools.html"],
      ["Prompt Library", "prompt-library.html"],
      ["Reference Lab", "reference.html"],
      ["Learning Lab", "learning-lab.html"]
    ]]
  ];
  const courseName = 'Explore Courses';
  const visitorCourses = learnerGroups[1][2].filter(([, href]) => href.startsWith('/courses/'))
    .map(([name, href]) => [name, href.replace(/\.html$/, '')]);
  const groups = isPublic ? [
    ["Home", "/", []],
    ["Start Here", "/start-here", []],
    [courseName, "/courses", visitorCourses],
    ["Career Paths", "/career-paths", []],
    ["Free Lesson", "/free-lesson", []]
  ] : learnerGroups;

  const route = href => {
    const url = new URL(href, location.origin);
    const path = url.pathname.replace(/\/$/, '') || '/';
    if (/^\/(course-info|courses)\//.test(path)) {
      return path.replace('/course-info/', '/courses/').replace(/\.html$/, '').replace(/-(extension|roadmap)$/, '').replace('/courses/catalog', '/courses');
    }
    if (isPublic && ['/', '/landing.html', '/public-pages/landing.html'].includes(path)) return '/';
    return ({
      '/': '/courses', '/index.html': '/courses', '/dashboard': '/courses',
      '/landing.html': '/courses', '/catalog.html': '/courses', '/overview': '/account', '/overview.html': '/account',
      '/studio': '/practice', '/studio.html': '/practice', '/career-path': '/career-paths', '/career-path.html': '/career-paths', '/verify': '/certificate', '/verify.html': '/certificate'
    })[path.replace(/^\/public-pages\//, '/')] || path.replace(/^\/public-pages\//, '/').replace(/\.html$/, '');
  };
  const link = (label, href, className = '') => {
    const url = new URL(href, location.origin);
    return '<a class="' + className + '" href="' + url.pathname + url.hash + '">' + label + '</a>';
  };
  const brand = '<a href="' + (isPublic ? '/' : '/index.html') + '" class="academy-brand"><img data-academy-logo src="/assets/icons/da-logo.svg" width="36" height="36" alt=""><span data-academy-name>DataLearning</span></a>';
  const account = isPublic
    ? '<div class="academy-account"><a class="academy-visitor-signin" data-academy-public-account href="/auth.html">Sign in</a></div>'
    : '<div class="academy-account"><a data-academy-profile href="/auth.html">Sign in</a><button type="button" data-academy-signout hidden>Sign out</button></div>';
  const chevron = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const arrow = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const groupLinks = items => items.map(([label, href]) => link('<span>' + label + '</span>' + arrow, href, 'academy-panel-link')).join('');
  const panelLinks = (label, href, items) => {
    const entries = items.filter(([, target]) => target !== href);
    if (label !== courseName) return '<div class="academy-panel-links">' + groupLinks(entries) + '</div>';
    const courses = entries.filter(([, target]) => target.startsWith('/courses/'));
    const resources = entries.filter(([, target]) => !target.startsWith('/courses/'));
    return '<div class="academy-panel-links academy-course-links">' + groupLinks(courses) + '</div>' +
      (resources.length ? '<div class="academy-panel-links academy-course-resources">' + groupLinks(resources) + '</div>' : '');
  };
  const desktop = groups.map(([label, href, items], i) => {
    const primary = link(label, href, 'academy-group-link');
    const isCourses = label === courseName;
    const dropdown = items.length ? '<button type="button" class="academy-disclosure" aria-label="' + label +
      ' options" aria-expanded="false" aria-controls="academy-section-' + i + '">' + chevron + '</button>' +
      '<div class="academy-dropdown' + (isCourses ? ' academy-dropdown-courses' : '') + '" id="academy-section-' + i + '" hidden>' +
      '<p class="academy-panel-heading">' + (isCourses ? (isPublic ? 'Preview a course' : 'Choose a course to study') : label) + '</p>' +
      panelLinks(label, href, items) + '</div>' : '';
    return '<div class="academy-nav-group">' + primary + dropdown + '</div>';
  }).join('');
  const mobileIcons={
    Home:'<path d="m3 11 9-8 9 8v9H6v-9m4 9v-6h4v6"/>',
    'Start Here':'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3 6-2 4-4 2 2-4 4-2Z"/>',
    'Explore Courses':'<path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3V5Zm9 2v14"/>',
    'Career Paths':'<path d="M4 20V12m8 8V4m8 16v-9M8 8l4-4 4 4"/>',
    'Free Lesson':'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4V8Z"/>',
    'My Learning':'<path d="M4 4h16v16H4zM8 9h8m-8 4h8m-8 4h5"/>',
    'Practice Hub':'<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16"/>',
    'AI Tutor':'<path d="M12 3v4m0 10v4M3 12h4m10 0h4M12 7l2 3 3 2-3 2-2 3-2-3-3-2 3-2 2-3Z"/>',
    'Study Tools':'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
  };
  const mobileIcon=label=>'<span class="academy-mobile-icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(mobileIcons[label]||mobileIcons.Home)+'</svg></span>';
  const mobileLabel=label=>'<span class="academy-mobile-label">'+mobileIcon(label)+'<span>'+label+'</span></span>';
  const mobile = groups.map(([label, href, items]) => {
    if (!items.length) return '<div class="academy-mobile-group">' + link(mobileLabel(label)+arrow, href, 'academy-panel-link academy-mobile-primary') + '</div>';
    const primaryLabel = label === courseName ? (isPublic ? 'View all course outlines' : 'Browse courses to study') : 'Open ' + label;
    return '<details class="academy-mobile-group"><summary>' + mobileLabel(label) + chevron + '</summary>' +
      link(primaryLabel, href, 'academy-panel-link academy-panel-primary') + panelLinks(label, href, items) + '</details>';
  }).join('');
  mount.innerHTML = '<header class="academy-header" aria-label="DataLearning site navigation">' +
    '<div class="academy-header-row">' + brand + '<nav class="academy-primary" aria-label="Academy">' + desktop +
    '</nav><div class="academy-actions">' + account + '</div>' +
    '<button type="button" class="academy-menu-button" aria-haspopup="dialog" aria-expanded="false" aria-controls="academy-menu" aria-label="Open navigation"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></header>' +
    '<dialog class="academy-menu" id="academy-menu" aria-label="Academy navigation"><div class="academy-menu-head">' + brand +
    '<button type="button" class="academy-menu-close" aria-label="Close navigation" autofocus><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke-linecap="round"/></svg></button></div><nav aria-label="Academy">' + mobile +
    '</nav><div class="academy-menu-footer">' + account + '<div class="academy-install-controls" data-pwa-install-controls><button type="button" class="academy-install-button" data-pwa-install aria-expanded="false" aria-controls="academy-install-help"><span data-dl-icon="smartphone" aria-hidden="true"></span>Install app</button><p id="academy-install-help" data-pwa-install-help role="status" hidden></p></div></div></dialog>';

  const menu = mount.querySelector('dialog');
  const open = mount.querySelector('.academy-menu-button');
  const disclosures = [...mount.querySelectorAll('.academy-disclosure')];
  const panel = button => document.getElementById(button.getAttribute('aria-controls'));
  function closeDropdowns() {
    for (const button of disclosures) {
      button.setAttribute('aria-expanded', 'false');
      panel(button).hidden = true;
    }
  }
  for (const button of disclosures) {
    button.addEventListener('click', () => {
      const show = panel(button).hidden;
      closeDropdowns();
      panel(button).hidden = !show;
      button.setAttribute('aria-expanded', String(show));
    });
    button.parentElement.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' && event.target === button) {
        event.preventDefault();
        if (panel(button).hidden) button.click();
        panel(button).querySelector('a')?.focus();
      }
      if (['ArrowDown','ArrowUp','Home','End'].includes(event.key) && !panel(button).hidden && panel(button).contains(event.target)) {
        const links=[...panel(button).querySelectorAll('a')], i=links.indexOf(document.activeElement);
        if(links.length){event.preventDefault();links[event.key==='Home'?0:event.key==='End'?links.length-1:(i+(event.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();}
      }
      if (event.key === 'Escape' && !panel(button).hidden) {
        closeDropdowns();
        button.focus();
      }
    });
  }
  document.addEventListener('click', event => {
    if (!event.target.closest('.academy-nav-group')) closeDropdowns();
  });
  open.addEventListener('click', () => {
    closeDropdowns();
    menu.showModal();
    open.setAttribute('aria-expanded', 'true');
  });
  menu.querySelector('.academy-menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('toggle', event => {
    if(event.target.matches?.('details.academy-mobile-group')&&event.target.open)
      menu.querySelectorAll('details[open]').forEach(item=>{if(item!==event.target)item.open=false});
  },true);
  menu.addEventListener('click', event => { if (event.target===menu || event.target.closest('a')) menu.close(); });
  menu.addEventListener('close', () => {
    open.setAttribute('aria-expanded', 'false');
    if (open.getClientRects().length) open.focus();
  });
  matchMedia('(min-width: 1181px)').addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });

  function markCurrent() {
    const current = route(location.pathname);
    const section = isPublic && current.startsWith('/courses/') ? 2 : !isPublic && current === '/profile' ? 0 : groups.findIndex(([, href, items]) => [href, ...items.map(([, target]) => target)].some(target => route(target) === current));
    mount.querySelectorAll('.academy-nav-group, .academy-menu .academy-mobile-group').forEach((group, i) => {
      group.toggleAttribute('data-current-group', i % groups.length === section);
    });
    mount.querySelectorAll('nav a').forEach(anchor => {
      const target = new URL(anchor.href);
      if (target.pathname === location.pathname && (!target.hash || target.hash === location.hash)) {
        anchor.setAttribute('aria-current', target.hash ? 'location' : 'page');
      } else anchor.removeAttribute('aria-current');
    });
  }
  function markLearningSection() {
    const legacy = '#course-progress-heading';
    const active = location.hash === legacy ? '#my-learning-courses' : (location.hash || '#my-learning-overview');
    document.querySelectorAll('.my-learning-tabs a').forEach(anchor => {
      if (anchor.hash === active) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    });
  }
  markCurrent();
  markLearningSection();
  window.addEventListener('hashchange', () => {
    markCurrent();
    markLearningSection();
  });
  // Compact bottom navigation on signed-in mobile hub pages. Dedicated editors keep their full viewport.
  const mobileHubRoutes=new Set(['/account','/courses','/practice-hub','/study-tools','/learning-coach','/reference','/prompt-library','/profile','/certificate','/career-setup','/career-paths','/learning-lab','/capstone','/capstone-guide','/preview']);
  const practiceRoutes = new Set(['/practice-hub','/capstone','/capstone-guide']);
  let bottomBar;
  function syncBottomNavigation(){
    const eligible=!isPublic&&mount.dataset.academySignedIn==='true'&&mobileHubRoutes.has(route(location.pathname));
    if(!eligible){bottomBar?.remove();bottomBar=null;document.body.classList.remove('ds-mobile-hub');return}
    if(bottomBar)return;
    bottomBar=document.createElement('nav');bottomBar.className='ds-bottom-nav';bottomBar.setAttribute('aria-label','Quick learning navigation');
    const items=[['Learn','/account.html','book-open'],['Courses','/index.html#zaDiscoverCards','graduation-cap'],['Practice','/practice-hub.html','code-2'],['Tutor','/tutor.html','chat']];
    for(const [label,href,iconName] of items){const anchor=document.createElement('a');anchor.href=href;const mark=document.createElement('span');mark.dataset.dlIcon=iconName;mark.setAttribute('aria-hidden','true');const caption=document.createElement('span');caption.textContent=label;anchor.append(mark,caption);const current = route(location.pathname);if(route(href)===current)anchor.setAttribute('aria-current','page');else if(label==='Practice'&&practiceRoutes.has(current))anchor.setAttribute('aria-current','location');bottomBar.append(anchor)}
    const more=document.createElement('button');more.type='button';more.setAttribute('aria-label','More navigation');const mark=document.createElement('span');mark.dataset.dlIcon='ellipsis';mark.setAttribute('aria-hidden','true');const caption=document.createElement('span');caption.textContent='More';more.append(mark,caption);more.addEventListener('click',()=>open.click());bottomBar.append(more);document.body.append(bottomBar);document.body.classList.add('ds-mobile-hub');window.DataLearningIcons?.refresh(bottomBar);
  }
  window.addEventListener('datalearning:navigation-session',syncBottomNavigation);
  window.addEventListener('hashchange',()=>{if(bottomBar){bottomBar.remove();bottomBar=null;syncBottomNavigation()}});
  function updateAccount(signedIn) {
    mount.dataset.academySignedIn = String(signedIn);
    mount.querySelectorAll('[data-academy-profile]').forEach(anchor => {
      anchor.href = signedIn ? '/profile.html' : '/auth.html';
      anchor.textContent = signedIn ? 'Profile' : 'Sign in';
      if (signedIn && route(location.pathname) === '/profile') anchor.setAttribute('aria-current', 'page');
      else anchor.removeAttribute('aria-current');
    });
    mount.querySelectorAll('[data-academy-signout]').forEach(button => { button.hidden = !signedIn; });
    window.dispatchEvent(new Event('datalearning:navigation-session'));
  }
  if (isPublic) {
    async function readPublicSession() {
      try {
        const response = await fetch('/api/auth/session?status=1', {
          credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) return;
        const { signedIn, canResume, isAdmin } = await response.json();
        const hasWorkspace = signedIn === true || canResume === true;
        const accountLink = hasWorkspace ? '/account.html' : '/auth.html';
        for (const anchor of mount.querySelectorAll('[data-academy-public-account]')) {
          anchor.href = accountLink;
          anchor.textContent = signedIn === true ? 'My Learning' : hasWorkspace ? 'Continue to My Learning' : 'Sign in';
          const existingAdminLink = anchor.parentElement.querySelector('[data-academy-public-admin]');
          if (signedIn === true && isAdmin === true && !existingAdminLink) {
            const admin = document.createElement('a');
            admin.dataset.academyPublicAdmin = '';
            admin.href = '/admin.html';
            admin.textContent = 'Admin workspace';
            anchor.after(admin);
          } else if (signedIn !== true || isAdmin !== true) existingAdminLink?.remove();
        }
        for (const anchor of document.querySelectorAll('[data-public-signin]')) {
          anchor.href = accountLink;
          anchor.textContent = hasWorkspace ? 'Continue to My Learning' : 'Sign in to continue';
        }
        updateAccount(signedIn === true);
      } catch { /* Public pages stay available without an account response. */ }
    }
    void readPublicSession();
    window.addEventListener('pageshow', event => { if (event.persisted) void readPublicSession(); });
  } else if (window.DALP_AUTH_GATE) {
    void window.DALP_AUTH_GATE.whenReady.then(user => updateAccount(Boolean(user)));
  }
  mount.querySelectorAll('[data-academy-signout]').forEach(button => {
    button.addEventListener('click', async () => {
      const controls = [...mount.querySelectorAll('[data-academy-signout]')];
      controls.forEach(control => { control.disabled = true; control.textContent = 'Signing out…'; });
      try {
        const response = await fetch('/api/auth/session', { method: 'DELETE', cache: 'no-store' });
        if (!response.ok) throw Error('Sign-out failed');
        await window.ZAH_DB?.client?.auth.signOut();
        window.DALP_AUTH_GATE?.clearLocalCourseCache();
        location.assign('/');
      } catch {
        controls.forEach(control => { control.disabled = false; control.textContent = 'Retry sign out'; });
      }
    });
  });

  function updateBrand(brand) {
    if (!brand) return;
    mount.querySelectorAll('[data-academy-name]').forEach(node => { const name=brand.name||'DataLearning';if(node.textContent!==name)node.textContent=name; });
    mount.querySelectorAll('[data-academy-logo]').forEach(node => { const src=window.DataLearningBrand?.logoFor?.(brand)||brand.logo||'/assets/icons/da-logo.svg';if(node.getAttribute('src')!==src)node.src=src;if(node.alt!=='')node.alt=''; });
  }
  updateBrand(window.DataLearningBrand?.current);
  window.addEventListener('datalearning:brand', event => updateBrand(event.detail));
})();


