/* QuoteMyLead blog prototype · fake data (02 §2, 04b §5). Titles and stations are verbatim from the live blog. */
(function () {
  'use strict';
  var LIVE = '..';

  var POSTS = [
    { id: 'P1', n: 1, slug: 'hvac-call-booking-rate', topic: 'Operations', tags: ['Operations', 'Booking'], min: 10,
      title: 'HVAC Call Booking Rate Benchmarks: Why the Median Shop Books About a Third of Calls (and What the Top 25% Do Differently)',
      short: 'HVAC Call Booking Rate Benchmarks: why the median shop books about a third of calls',
      head: 'HVAC Call Booking Rate Benchmarks', italic: 'Benchmarks',
      support: 'Why the Median Shop Books About a Third of Calls (and What the Top 25% Do Differently)',
      fit: ['office', 'owner'], cover: 'C08', magnet: null,
      stations: ['The short answer', 'What does HVAC call booking rate measure?', 'What is a good call booking rate for an HVAC company?', 'Why do small HVAC shops book fewer calls?', 'What do the top 25% of HVAC shops do differently?', 'How do you reach HVAC shoppers who never call?', 'How do you measure your HVAC booking rate?', 'What else do HVAC owners ask about call booking rate?', 'What should you do first to book more HVAC calls?'] },
    { id: 'P2', n: 2, slug: 'hvac-leads-not-converting', topic: 'Lead response', tags: ['Lead response', 'Reply time'], min: 15,
      title: "Why HVAC Leads Don't Book: A Lead Leak Audit From Click to Booked Job",
      short: "Why HVAC Leads Don't Book: A Lead Leak Audit From Click to Booked Job",
      head: "Why HVAC Leads Don't Book", italic: 'Book', support: 'A Lead Leak Audit From Click to Booked Job',
      fit: ['office', 'owner'], cover: 'C01', magnet: 'checklist',
      stations: ["Why doesn't cost per lead show where HVAC leads leak?", 'How do you audit HVAC lead leaks from click to booked job?', 'What benchmarks should you compare at each step?', 'Run it this week', 'Common questions about HVAC lead conversion', 'Which HVAC lead leak should you fix first?', "Why we're writing this"] },
    { id: 'P3', n: 3, slug: 'hvac-cost-per-booked-job', topic: 'Marketing', tags: ['Marketing', 'Ads'], min: 12,
      title: 'Cost Per Booked Job: The HVAC Marketing Number That Beats Cost Per Lead (Free Calculator)',
      short: 'Cost Per Booked Job: the number that beats cost per lead',
      head: 'Cost Per Booked Job', italic: 'Job', support: 'The HVAC Marketing Number That Beats Cost Per Lead (Free Calculator)',
      fit: ['owner', 'office'], cover: 'C04', magnet: 'calculator',
      stations: ['The short version', 'Cost per lead grades the ad. You pay for the schedule.', 'How to calculate cost per booked job', 'Where $5,000 a month in Google Ads actually goes', 'Why small fixes beat a bigger budget', 'The four leaks between the click and the truck', 'LSA vs. Google Ads vs. SEO on one scoreboard', "What's a good cost per booked job?", 'Run your own numbers: the free cost-per-booked-job calculator', 'Getting clean numbers without an expensive setup', 'What to do in the next 30 minutes', 'One more thing'] },
    { id: 'P4', n: 4, slug: 'hvac-sticker-shock', topic: 'Online pricing', tags: ['Online pricing', 'Price book'], min: 12,
      title: 'HVAC Sticker Shock: Why Homeowners Expect Under $7,500 and How Contractors Close the Gap',
      short: 'HVAC Sticker Shock: why homeowners expect under $7,500, and how to close the gap',
      head: 'HVAC Sticker Shock', italic: 'Shock', support: 'Why Homeowners Expect Under $7,500 and How Contractors Close the Gap',
      fit: ['owner', 'tech'], cover: 'C02', magnet: null,
      stations: ['What is HVAC sticker shock?', 'How much do homeowners expect to pay for HVAC replacement?', "Why can't you close the gap by cutting prices?", 'Why do homeowners underestimate HVAC replacement cost?', 'How can HVAC contractors prevent sticker shock before the visit?', 'How should comfort advisors present an HVAC replacement price?', 'Does financing reduce HVAC sticker shock?', 'Related questions about HVAC replacement pricing', 'What should HVAC contractors do this week to prevent sticker shock?', 'One more thing'] },
    { id: 'P5', n: 5, slug: 'hvac-online-pricing', topic: 'Online pricing', tags: ['Online pricing'], min: 15,
      title: 'Should HVAC Contractors Put Prices on Their Website?',
      short: 'Should HVAC Contractors Put Prices on Their Website?',
      head: 'Should HVAC Contractors Put Prices on Their Website?', italic: 'Prices', support: null,
      fit: ['owner'], cover: 'C09', magnet: null,
      stations: ['The short version', 'What is HVAC online pricing?', 'Do homeowners want HVAC prices online?', 'How many HVAC contractors list prices online?', 'What are the benefits of posting HVAC prices online?', 'What are the disadvantages of posting HVAC prices online?', 'Which HVAC jobs should have prices on the website?', 'How do you publish HVAC prices on your website?', 'What legal rules apply to HVAC prices on a website?', 'How does Google’s "Online estimates" filter affect HVAC contractors?', 'How do AI search tools use HVAC pricing information?', 'How should you present replacement prices to avoid sticker shock?', 'Do HVAC contractors need software to show prices online?', 'What should you do first?'] }
  ];

  /* Cover artworks (04b §6). tone: the art's ground for text, per colourway. */
  var COVERS = {
    C01: { post: 'P2', tpl: 'aerial', fig: 'The leak audit', idea: 'Seen from above at night, a line of tiny homeowners walks a winding path from a glowing phone to a parked service van; seven missing paving slabs drop them off the route, and only one warm dot reaches the van door.' },
    C02: { post: 'P4', tpl: 'engraved', fig: 'Good, Better, Best', idea: 'Three engraved condensers stand in a row, growing from Good to Better to Best, each with its fan swapped for a flat colour block, and a small warm price tag is tied to the smallest one.' },
    C03: { post: 'P5', tpl: 'dial', fig: 'The pricing dial', idea: 'A huge thermostat dial cut by the right edge of the frame, its scale reading Fixed, Range and Process, with the needle resting on Range.' },
    C04: { post: 'P3', tpl: 'poster', fig: 'The booked drive', idea: 'A flat-poster house at first light with a service van in the drive, its side door open on a clipboard of booked jobs: the thing the ad money is meant to buy.' },
    C05: { post: 'P3', tpl: 'ticket', fig: 'The job ticket', idea: 'A job ticket pinned to a measured grid, its cost lines running from ad spend down to the one line that counts, cost per booked job, marked in lime.' },
    C06: { post: 'P2', tpl: 'net', fig: 'The leaky net', idea: 'A landing net enters from the bottom-left corner; two cool dots slip through holes torn in its mesh while one warm dot stays caught.' },
    C07: { post: 'P1', tpl: 'guilloche', fig: 'The benchmark', idea: 'A banknote-fine rosette engraved around a desk phone handset, with one third of its rings inked and the rest left pale.' },
    C08: { post: 'P1', tpl: 'stat', fig: 'The call spike', idea: 'Three call slips stuck on a dispatcher’s desk spike, only the top one stamped Booked, in front of a 1 in 3 cut out of the dark and lit from behind.' },
    C09: { post: 'P5', tpl: 'glass', fig: 'The pricing playbook', idea: 'A frosted card titled Online pricing lies over an engraved house-and-condenser plate, with fourteen thin segments for the playbook’s fourteen parts, the first one filled.' },
    C10: { post: 'P3', tpl: 'guilloche', fig: 'The booked-job note', idea: 'A banknote rosette whose fine lines all funnel into one small notched job ticket at its centre.' }
  };
  var PRIMARY_CW = { C01: 'forest', C02: 'paper', C05: 'paper', C08: 'forest', C09: 'cool', C03: 'forest', C04: 'warmcool', C06: 'paper', C07: 'cool', C10: 'green' };
  var DARK = { forest: 1, green: 1 };

  function file(id, ratio) {
    var c = COVERS[id];
    return 'c' + id.slice(1) + '-' + c.post.toLowerCase() + '-' + c.tpl + '-' + ratio + '.svg';
  }
  function post(id) { for (var i = 0; i < POSTS.length; i++) if (POSTS[i].id === id || POSTS[i].slug === id) return POSTS[i]; return null; }

  /* Slot map (04b §5). */
  var HERO = [
    { slot: 'Hero 1', post: 'P2', cover: 'C01', cw: 'forest' },
    { slot: 'Hero 2', post: 'P4', cover: 'C02', cw: 'paper' },
    { slot: 'Hero 3', post: 'P5', cover: 'C03', cw: 'forest' },
    { slot: 'Hero 4', post: 'P3', cover: 'C04', cw: 'warmcool' }
  ];
  var POPULAR = [
    { slot: 'Popular 1', post: 'P3', cover: 'C05', cw: 'cool' },
    { slot: 'Popular 2', post: 'P2', cover: 'C06', cw: 'paper' },
    { slot: 'Popular 3', post: 'P1', cover: 'C07', cw: 'cool' },
    { slot: 'Popular 4', post: 'P4', cover: 'C02', cw: 'paper' }
  ];
  function g(p, c, cw) { return { post: p, cover: c, cw: cw }; }
  /* One page: five real articles, each once (no repeats dressed up as more pages). The sixth cell is the subscribe card. */
  var PAGES = [
    [g('P1', 'C08', 'forest'), g('P2', 'C01', 'paper'), g('P3', 'C10', 'green'), g('P4', 'C02', 'cool'), g('P5', 'C09', 'paper')]
  ];
  PAGES.forEach(function (pg, i) { pg.forEach(function (s, j) { s.slot = 'Grid p' + (i + 1) + ' · ' + (j + 1); s.repeat = i > 0; }); });

  var ORDER = { owner: ['P5', 'P3', 'P4', 'P1', 'P2'], office: ['P2', 'P1', 'P3', 'P4', 'P5'] };

  var FIELD = [
    { id: 'oh-van', file: 'oh-van-northwind.svg', name: 'Van door decal', groups: ['ooh'], idea: 'A Northwind Heating & Air service van with the instant-quote decal on its sliding door.' },
    { id: 'oh-yard', file: 'oh-yard-northwind.svg', name: 'Yard sign with QR', groups: ['ooh', 'print'], idea: 'A Northwind Heating & Air yard sign on a wire stake: How much? Scan for your price.' },
    { id: 'oh-card', file: 'oh-card-northwind.svg', name: 'Business card', groups: ['print'], idea: 'A Northwind Heating & Air business card, front and back, with a cropped dial arc.' },
    { id: 'oh-dooh', file: 'oh-dooh-northwind.svg', name: 'DOOH screen', groups: ['ooh'], idea: 'A street screen showing Northwind’s Good, Better and Best sample prices.' }
  ];

  /* Cover files delivered to covers/ (A5). Add a name here when a file lands; anything not listed shows the labelled placeholder.
     A fixed list, so the prototype works on any static host (no directory listing, no 404s). */
  var COVER_FILES = [
    'c01-p2-aerial-16x9.svg',
    'c01-p2-aerial-1x1.svg',
    'c01-p2-aerial-7x6.svg',
    'c02-p4-engraved-16x9.svg',
    'c02-p4-engraved-1x1.svg',
    'c02-p4-engraved-7x4.svg',
    'c02-p4-engraved-7x6.svg',
    'c03-p5-dial-16x9.svg',
    'c03-p5-dial-1x1.svg',
    'c03-p5-dial-7x6.svg',
    'c04-p3-poster-16x9.svg',
    'c04-p3-poster-1x1.svg',
    'c04-p3-poster-7x6.svg',
    'c05-p3-ticket-7x4.svg',
    'c06-p2-net-7x4.svg',
    'c06-p2-net-7x6.svg',
    'c07-p1-guilloche-7x4.svg',
    'c07-p1-guilloche-7x6.svg',
    'c08-p1-stat-16x9.svg',
    'c08-p1-stat-1x1.svg',
    'c08-p1-stat-7x4.svg',
    'c08-p1-stat-7x6.svg',
    'c09-p5-glass-16x9.svg',
    'c09-p5-glass-1x1.svg',
    'c09-p5-glass-7x4.svg',
    'c09-p5-glass-7x6.svg',
    'c10-p3-guilloche-7x6.svg',
    'oh-card-northwind.svg',
    'oh-dooh-northwind.svg',
    'oh-van-northwind.svg',
    'oh-yard-northwind.svg'
  ];

  /* Functional timings (ms). The reference pages read these, so the motion table can't drift from the code. */
  var TIMING = { heroHold: 6000, toneSwitch: 350, swipe: 40, debounce: 200, submit: 900, labelSwap: 100, toast: 2000, settle: 800, stagger: 120, flip: 220 };

  window.QML = window.QML || {};
  window.QML.data = { LIVE: LIVE, COVER_FILES: COVER_FILES, TIMING: TIMING, POSTS: POSTS, COVERS: COVERS, PRIMARY_CW: PRIMARY_CW, DARK: DARK, HERO: HERO, POPULAR: POPULAR, PAGES: PAGES, ORDER: ORDER, FIELD: FIELD, file: file, post: post,
    DATE: 'December 16, 2026' };
})();
