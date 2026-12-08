# Fudan Zhongni Education Award - Candidate Teaching Profiles

https://luyi210.github.io/fudan-zhongni-teachers/

Current release: 20261208-clearer-relay-r15.

A coordinated entry sequence links connector light (portrait-edge light on compact screens), photo push and settle, landing sweep and four headings entering 120ms apart. The sequence now lasts about 2.23 seconds, with a 1.6-second eased photo entry and a smaller settling overshoot. The broader, brighter light trail lasts 1.3 seconds; the wider landing sweep lasts 1.25 seconds. It runs on opening, teacher navigation and award changes. One-shot effects are removed after entry; reduced-motion preference omits the lights.

All 12 non-animation stylesheets remain byte-identical to r14 (and r13), and static HTML differs only in script/style cache keys. A real-browser, same-window before/after comparison at 1280x720, 390x844, 320x568, 844x390 and 837x955 confirmed identical photo, identity and story geometry, font sizes and colors. The complete copy remains visible without a body scrollbar. Regression covers all 33 teachers, rapid/cross-award queues, directory, keyboard, touch, autoplay, background resume, cold images, staggered headings and effect cleanup. JavaScript keyframes use transform and opacity only.

The r13 layout is preserved. Teacher information, body copy, course/numeric emphasis and all four section labels use one ink color (#344b65). Labels retain their inline placement and use 700 weight at 1.1 times body size (1.12 on mobile). Navigation behavior is preserved.

All 33 profiles were checked in a real browser at both 1280x720 and 390x844: one text color, four larger bold labels, complete copy without body scrolling or clipping. Extra checks covered the longest profile at 320x568 and 844x390. All 132 source sections and approved portraits/avatars are unchanged.

Each complete four-section profile now fits in one slide. Font size adapts to the current profile and viewport before entry, with cached sizing and resize/font-load updates. Body scrollbars, reading progress and automatic text scrolling are removed. Wheel, keyboard and touch gestures over the copy can navigate teachers.

Observed r13 body sizes are 17.2–20px on desktop and 14–16.8px on mobile. Labels measure 18.92–22px and 15.68–18.816px respectively. Compact phones use a smaller portrait area.

All 33 profiles use the latest accepted revision of the supplied candidate copy. Each profile contains four complete sections: 育人之问, 课堂实践, 发展成效 and 育人之答 (132 sections in total). Deleted revisions and comments are excluded. Approved portraits and avatars are unchanged.

The header displays the exact candidate title for the selected award (8 distinguished or 25 excellent candidates). All 33 profiles include the ordering note below their school information.

Verified title switching and directory navigation in a real browser, plus desktop, mobile, small-screen and landscape layouts at 1280x720, 390x844, 320x568 and 844x390. Static site served from the main branch root.

Preview rectangles are now upright above and below the main portrait, including during teacher handoffs. Translation, depth, scaling, photos, copy and light sweeps remain available. Verified visually in desktop and mobile layouts.

The r10 copy update was checked against all 132 final source sections, plus the existing interaction regression and real-browser desktop (1280x720) and mobile (390x844) layouts. The r11 release adds content fitting and retains the complete source text.
