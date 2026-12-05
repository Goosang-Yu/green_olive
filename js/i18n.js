(function () {
  const translations = {
    '.brand > span:not(.brand-description)': 'Green Olive<small>PRAISE &amp; PRAYER</small>',
    '.brand-description': 'Praise & Prayer at St. Francis of Assisi Korean Catholic Church, Manhattan',
    '.header .brand-description': 'St. Francis of Assisi<br>Korean Catholic Church<br>Praise &amp; Prayer',
    '.footer-brand > span:not(.brand-description)': 'Green Olive',
    '.footer-brand + p': 'United in praise, resting in the Word.',
    '.footer-right a': 'Back to top ↑',
    '.gallery-page .footer-right a, .notice-page .footer-right a': 'Home →',
    '.gallery-home-link': '← Back to home',
    '.menu-toggle': 'Menu <span>☰</span>',
    '#nav a[href="#about"]': 'About',
    '#nav a[href="#notices"]': 'Notices',
    '#nav a[href="#location"]': 'Visit Us',
    '#nav a[href="#contact"]': 'Contact <span>↗</span>',
    '.hero-kicker': 'A time when songs become prayer',
    '.hero h1': 'Rest in praise,<br><em>grow in the Word</em>',
    '.hero-desc': 'Pause in the midst of daily life, sing together,<br>and listen to the Word of God.<br>We warmly invite you to Green Olive.',
    '.hero-actions .primary': 'Discover Green Olive <span>↗</span>',
    '.hero-actions .text-link': 'Prayer meeting notices <span>→</span>',
    '#thumbnail-placeholder': 'Please look forward to<br>our next gathering.',
    '.art-caption span:first-child': 'Songs we sing, the Word we share',
    '.intro h2': 'Open our hearts in praise,<br><em>grow deeper in the Word</em>',
    '.intro-main > p:first-child': 'What message lies within the hymns<br>we have sung so often?',
    '.intro-main > p:nth-child(2)': 'Green Olive is a Catholic praise and prayer gathering where we sing together, discover God’s Word in the lyrics, and reflect on it at a gentle pace.',
    '.intro-main > p:nth-child(3)': 'If you have wished for more time to reflect on the hymns sung at Mass, join us to sing together and encounter the Word that stays in your heart.',
    '.values > div:nth-child(1) h3': 'Praise together',
    '.values > div:nth-child(1) p': 'We sing with one voice<br>and open our hearts in prayer.',
    '.values > div:nth-child(2) h3': 'Reflect on the Word',
    '.values > div:nth-child(2) p': 'We carry the Word in song<br>quietly in our hearts.',
    '.values > div:nth-child(3) h3': 'Share our hearts',
    '.values > div:nth-child(3) p': 'We share the grace<br>each of us has received.',
    '.notice-section h2': 'Prayer meeting <em>notices</em>',
    '.notice-section .section-description': 'News and updates from Green Olive.',
    '#show-all': 'View all notices <span aria-hidden="true">↗</span>',
    '.notice-foot': 'Small songs come together in prayer. <span>✳</span>',
    '.location h2': 'A place to <em>gather</em>',
    '.location-lead': 'Join us in praise and prayer<br>in the heart of Manhattan.',
    '.address strong': 'St. Francis of Assisi Korean Catholic Church',
    '.address a': 'View on map ↗',
    '#directions-open': 'Detailed directions <span aria-hidden="true">↗</span>',
    '.location-card-inner h3': 'Meet us here',
    '.gallery-section h2': 'Moments <em>together</em>',
    '.gallery-section .section-description': 'A glimpse of our time together in praise and prayer.',
    '.gallery-bottom-actions > a': 'View all photos <span aria-hidden="true">↗</span>',
    '.contact h2': 'Have a question?',
    '.contact p:last-child': 'Please feel free to ask about our prayer meetings.<br>Contact information will be shared soon.',
    '#directions-title': 'Detailed directions',
    '.directions-intro': 'Come to St. Francis of Assisi Korean Catholic Church.<br><strong>135 W 31st St, New York, NY 10001</strong>',
    '.directions-steps li:nth-child(1) p': 'Facing the main church entrance, go to the right to find the door shown below.',
    '.directions-steps li:nth-child(2) p': 'Once inside, you will find another door leading to the inner area. The office manager monitors this door and can unlock it for you when you make eye contact to indicate you would like to enter.',
    '.directions-steps li:nth-child(3) p': 'Go down the stairs and follow the passage inside to the lower church.',
    '.directions-steps li:nth-child(1) .directions-photo-placeholder': 'Photo of the right-hand entrance coming soon',
    '.directions-steps li:nth-child(2) .directions-photo-placeholder': 'Photo of the inner door coming soon',
    '.directions-steps li:nth-child(3) .directions-photo-placeholder': 'Photo of the stairs and lower church coming soon',
    '.directions-back': 'Close ←',
    '#dialog-thumbnail-button span': 'Enlarge poster +',
    '.dialog-back': 'Back to list ←'
  };
  const labels = {
    '.brand': 'Green Olive home', '#nav': 'Main navigation',
    '#directions-dialog .dialog-close': 'Close directions', '#notice-dialog .dialog-close': 'Close notice',
    '#dialog-thumbnail-button': 'Enlarge poster', '#poster-dialog': 'Enlarged poster',
    '.poster-close': 'Close enlarged poster', '#photo-dialog': 'Enlarged activity photo',
    '.photo-close': 'Close enlarged photo', '#gallery-list': 'Activity photos',
    '.gallery-prev': 'Previous photos', '.gallery-next': 'Next photos', '.notice-pagination': 'Notice pages'
  };
  const saved = [];
  for (const [selector, english] of Object.entries(translations)) {
    document.querySelectorAll(selector).forEach(node => saved.push({node, korean: node.innerHTML, english}));
  }
  const savedLabels = [];
  for (const [selector, english] of Object.entries(labels)) {
    document.querySelectorAll(selector).forEach(node => savedLabels.push({node, korean: node.getAttribute('aria-label'), english}));
  }
  const titles = {ko: document.title, en: document.body.classList.contains('notice-page') ? 'Notices | Green Olive' : document.body.classList.contains('gallery-page') ? 'Photo Gallery | Green Olive' : 'Green Olive | Praise & Prayer'};
  const words = {
    noticeEmpty: ['새로운 기도회 소식을 준비하고 있습니다.', 'New prayer meeting notices are coming soon.'],
    noticeError: ['공지사항을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.', 'Unable to load notices. Please try again later.'],
    galleryEmpty: ['함께한 순간의 사진을 준비하고 있습니다.', 'Photos of our time together are coming soon.'],
    galleryError: ['활동 사진을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.', 'Unable to load photos. Please try again later.'],
    photo: ['기도회 활동 사진', 'Prayer meeting photo'],
    enlarge: ['확대 보기', 'enlarge'], poster: ['포스터', 'poster']
  };
  let lang = 'ko';
  try { if (localStorage.getItem('greenOliveLanguage') === 'en') lang = 'en'; } catch (_) {}
  window.greenOliveLanguage = () => lang;
  window.greenOliveT = key => words[key]?.[lang === 'en' ? 1 : 0] || key;
  const switcher = document.createElement('div');
  switcher.className = 'language-switch';
  switcher.innerHTML = '<label for="language-select">언어</label><select id="language-select"><option value="ko">한글</option><option value="en">English</option></select>';
  const select = switcher.querySelector('select');
  document.querySelector('.header').append(switcher);
  function setLanguage(value) {
    lang = value;
    document.documentElement.lang = lang;
    document.title = titles[lang];
    saved.forEach(item => { item.node.innerHTML = lang === 'en' ? item.english : item.korean; });
    savedLabels.forEach(item => { if (item.korean !== null) item.node.setAttribute('aria-label', lang === 'en' ? item.english : item.korean); });
    select.value = lang;
    switcher.querySelector('label').textContent = lang === 'en' ? 'Language' : '언어';
    try { localStorage.setItem('greenOliveLanguage', lang); } catch (_) {}
    window.dispatchEvent(new Event('greenolive:language'));
  }
  select.addEventListener('change', () => setLanguage(select.value));
  setLanguage(lang);
})();
