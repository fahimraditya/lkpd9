import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

export type Lang = 'id' | 'en'

type Dict = Record<string, string>

const ID: Dict = {
  'nav.dashboard': 'Dashboard',
  'nav.myia': 'My IA',
  'nav.subject': 'Subject',
  'nav.leaderboard': 'Leaderboard',
  'role.student': 'Siswa',
  'menu.settings': 'Pengaturan',
  'menu.logout': 'Keluar',
  'login.tagline': 'Ruang IA pribadi untuk siswa IB.',
  'login.sub': 'Rencanakan dan simpan progres IA kamu secara pribadi.',
  'login.button': 'Masuk dengan Google',
  'login.busy': 'Membuka Google...',
  'login.hint':
    'Akun baru akan meminta nama asli sebelum Dashboard tersedia.',
  'login.visualSub': '10 subject · 4 pilihanmu · 1 progres yang kamu pegang sendiri',
  'dash.greet.morning': 'Selamat pagi',
  'dash.greet.afternoon': 'Selamat siang',
  'dash.greet.evening': 'Selamat sore',
  'dash.greet.night': 'Selamat malam',
  'dash.focus': 'Fokus',
  'dash.next': 'Langkah berikutnya',
  'dash.deadline': 'Tenggat',
  'dash.noDeadline': 'Belum ada tenggat',
  'dash.progressTitle': 'Progres IA',
  'dash.viewMyIa': 'Lihat My IA',
  'dash.sources': 'Sumber',
  'dash.privateTitle': 'Ruang pribadi',
  'dash.privateCopy':
    'Data IA kamu tersimpan privat. Hanya kamu yang dapat membaca atau mengubahnya.',
  'dash.shareTitle': 'Berbagi progres',
  'dash.shareCopy':
    'Jika diaktifkan, nama dan progresmu muncul di Leaderboard.',
  'dash.shareOn': 'Aktifkan berbagi',
  'dash.shareOff': 'Nonaktifkan berbagi',
  'dash.history': 'Riwayat progres',
  'dash.activityTitle': 'Aktivitas 7 hari terakhir',
  'dash.activityEmpty': 'Belum ada aktivitas minggu ini.',
  'dash.emptyMilestones':
    'Belum ada milestone. Tambahkan tenggat di My IA agar tidak terlewat.',
  'dash.emptyEvents': 'Belum ada riwayat. Aktivitas pertamamu akan muncul di sini.',
  'dash.milestones': 'Tenggat terdekat',
  'dash.doneSummary': '{done} dari {total} selesai',
  'dash.saving': 'Memperbarui data...',
  'dash.loading': 'Memuat Dashboard...',
  'dash.unavailableTitle': 'Ruang IA belum tersedia',
  'dash.unavailableCopy': 'Muat ulang halaman atau coba lagi nanti.',
  'settings.title': 'Pengaturan',
  'settings.sub': 'Profil, tampilan, privasi, dan sesi akunmu.',
  'settings.profile': 'Profil',
  'settings.name': 'Nama',
  'settings.role': 'Peran',
  'settings.email': 'Email',
  'settings.bioAdvisor': 'Bio advisor',
  'settings.profileHint':
    'Nama diatur saat pertama kali masuk. Peran advisor hanya untuk akun yang terpilih.',
  'settings.appearance': 'Tampilan',
  'settings.theme': 'Warna tema',
  'theme.system': 'Sistem',
  'theme.light': 'Terang',
  'theme.dark': 'Gelap',
  'theme.systemNowLight': 'Sistem (saat ini terang)',
  'theme.systemNowDark': 'Sistem (saat ini gelap)',
  'settings.themeHint':
    'Pilihan ini tersimpan di perangkat ini saja. “Sistem” mengikuti pengaturan perangkatmu.',
  'settings.language': 'Bahasa',
  'settings.languageHint': 'Bahasa antarmuka di perangkat ini saja.',
  'settings.privacy': 'Privasi',
  'settings.shareName': 'Tampilkan progres di leaderboard',
  'settings.shareDesc':
    'Nama, subject, dan persentase progresmu akan terlihat pengguna lain di halaman Leaderboard.',
  'settings.subjectTitle': 'Subject IA',
  'settings.subjectDesc':
    'Pilih tepat 4 subject — wajib 1 dari Group 3, 1 dari Group 4, dan 1 dari Group 5. Advisor dengan subject yang sama dapat melihat dan mengomentari IA milikmu.',
  'settings.saveSubjects': 'Simpan subject',
  'settings.advisorTitle': 'Advisor',
  'settings.advisorActive':
    'Kamu aktif sebagai advisor{subject}. Siswa dengan subject itu dapat meminta feedback dan chat denganmu.',
  'settings.advisorEligible':
    'Akunmu terpilih menjadi advisor. Lengkapi bio dan subject yang kamu tangani lalu aktifkan.',
  'settings.advisorInactive':
    'Kamu belum menjadi advisor. Hanya akun yang terpilih yang dapat mengaktifkannya — jika akunmu terpilih, lengkapi bio dan subject lalu aktifkan.',
  'settings.bioLabel': 'Bio singkat',
  'settings.bioPlaceholder': 'Contoh: siap bantu RQ dan struktur IA',
  'settings.advisorSubjectLabel': 'Subject yang kamu tangani',
  'settings.pickSubject': 'Pilih subject',
  'settings.activate': 'Aktifkan advisor',
  'settings.deactivate': 'Nonaktifkan advisor',
  'settings.openClientPage': 'Buka Meet Your Client',
  'settings.sessionTitle': 'Sesi',
  'settings.sessionCopy':
    'Keluar dari perangkat ini. Progres IA-mu tersimpan dan menunggu login berikutnya.',
  'picker.required': 'wajib ≥1',
  'picker.count': '{n}/4 dipilih',
  'picker.complete': 'lengkap',
  'picker.pickFour': 'Pilih tepat 4 subject (baru {n}).',
  'picker.missingGroup': 'Wajib minimal 1 subject dari {group}.',
  'advisor.subClient':
    'Client dengan subject yang sama denganmu — lihat IA mereka, beri komentar, dan balas permintaan feedback.',
  'advisor.subEligible': 'Satu langkah lagi sebelum client-mu muncul di sini.',
  'advisor.subStudent':
    'Temui advisor untuk subject-mu, minta feedback, dan diskusi.',
  'advisor.bannerTitle': 'Akunmu terpilih menjadi advisor',
  'advisor.bannerCopy':
    'Aktifkan di Pengaturan untuk mulai melihat client yang subjectnya sama dengan yang kamu tangani.',
  'advisor.openSettings': 'Buka Pengaturan',
  'advisor.tabClient': 'Client',
  'advisor.tabFind': 'Cari Advisor',
  'advisor.tabMine': 'Permintaan Saya',
  'advisor.tabInbox': 'Inbox Advisor',
  'advisor.tabChat': 'Chat',
  'advisor.available': 'Advisor tersedia',
  'advisor.noAdvisors': 'Belum ada advisor.',
  'advisor.requestFeedback': 'Minta feedback',
  'advisor.sendRequestTitle': 'Kirim permintaan',
  'advisor.messageLabel': 'Pesan',
  'advisor.sendRequest': 'Kirim permintaan',
  'advisor.myRequests': 'Permintaan saya',
  'advisor.noRequests': 'Belum ada permintaan.',
  'advisor.openChat': 'Buka chat',
  'advisor.inboxTitle': 'Inbox advisor',
  'advisor.noInbox': 'Belum ada permintaan masuk.',
  'advisor.accept': 'Terima',
  'advisor.decline': 'Tolak',
  'advisor.chatTitle': 'Chat',
  'advisor.pickRequestChat':
    'Pilih permintaan yang diterima untuk membuka chat.',
  'advisor.noMessages': 'Belum ada pesan.',
  'advisor.send': 'Kirim',
  'advisor.statusPending': 'Menunggu',
  'advisor.statusAccepted': 'Diterima',
  'advisor.statusRejected': 'Ditolak',
  'students.title': 'Client yang membutuhkanmu',
  'students.loading': 'Memuat siswa...',
  'students.empty':
    'Belum ada client dengan subject yang sama. Client baru akan muncul di sini.',
  'students.readOnly':
    'Hanya baca. Kamu bisa memberi komentar, bukan mengubah isi.',
  'students.openComments': '{n} komentar terbuka',
  'students.parts': 'bagian',
  'students.commentFor': 'Komentar untuk {title}',
  'students.sendComment': 'Kirim komentar',
  'students.markDone': 'Tandai selesai',
  'students.reopen': 'Buka lagi',
  'students.resolved': 'Selesai',
  'students.notFilled': 'Belum diisi.',
  'subjects.title': 'Subject',
  'subjects.sub':
    'Pilih subject IB kamu, lalu buka template, panduan, dan bantuan RQ.',
  'subjects.tileSub': 'Template, panduan, dan bantuan RQ',
  'subjects.open': 'Buka',
  'subject.notFound': 'Subject tidak ditemukan',
  'subject.groupLine': 'Group {group}. Template, panduan, kerangka, dan bantuan RQ.',
  'subject.tabTemplate': 'Template',
  'subject.tabGuides': 'Panduan',
  'subject.tabFramework': 'Kerangka & Draft',
  'subject.tabRq': 'RQ',
  'subject.openTemplate': 'Buka dokumen template',
  'subject.openGuide': 'Buka dokumen panduan',
  'subject.placeholderHint':
    'Ganti link placeholder dengan file Google Docs milikmu.',
  'subject.frameworkTitle': 'Kerangka & Draft',
  'subject.frameworkCopy':
    'Buka My IA untuk mengisi kerangka dasar. Tambahkan link draft Google Docs di sini.',
  'subject.openFramework': 'Buka Kerangka',
  'subject.draftLabel': 'Link draft Google Docs',
  'subject.saveDraft': 'Simpan link draft',
  'subject.draftPrefix': 'Draft',
  'subject.rqTitle': 'Research question',
  'subject.rqLabel': 'RQ kamu',
  'subject.ideaLabel': 'Ide awal',
  'subject.ideaPlaceholder': 'Tulis ide, topik, atau data yang kamu punya.',
  'subject.noRqLabel': 'Saya belum punya RQ',
  'subject.rqHowTo': 'Cara menemukan RQ (IB)',
  'subject.rqExamplesTitle': 'Contoh RQ yang baik',
  'subject.rqExamplesHint':
    'Ilustrasi pola RQ yang kuat — rumuskan RQ-mu sendiri dari koteks dan datamu.',
  'subject.saveRq': 'Simpan RQ',
  'subject.credit': 'Foto latar: {credit}',
  'lb.sub': 'Peringkat live dari pengguna yang memilih berbagi progres.',
  'lb.catProgress': 'Progres Tertinggi',
  'lb.catAdvisors': 'Advisor Terbaik',
  'lb.catActive': 'Paling Rajin',
  'lb.allSubjects': 'Semua subject',
  'lb.sort': 'Urutkan',
  'lb.sortProgressOverall': 'Progres tertinggi',
  'lb.sortName': 'Nama A–Z',
  'lb.sortCompleted': 'Bagian selesai terbanyak',
  'lb.sortHelped': 'Siswa terbantu terbanyak',
  'lb.sortOverall': 'Progres IA tertinggi',
  'lb.sortEvents': 'Paling aktif 30 hari',
  'lb.loading': 'Memuat leaderboard…',
  'lb.tryAgain': 'Coba lagi',
  'lb.errorTitle': 'Leaderboard belum bisa dimuat',
  'lb.emptyTitle': 'Leaderboard masih kosong',
  'lb.emptyCopy':
    'Belum ada pengguna yang membagikan progresnya. Jadilah yang pertama muncul di sini.',
  'lb.emptyCta': 'Aktifkan berbagi progresmu',
  'lb.emptyAdvisorsTitle': 'Belum ada advisor aktif',
  'lb.emptyAdvisorsCopy':
    'Advisor terbaik akan muncul di sini setelah advisor terpilih membantu siswa.',
  'lb.emptyAdvisorsCta': 'Buka halaman advisor',
  'lb.filteredTitle': 'Belum ada untuk {subject}',
  'lb.filteredCopy': 'Belum ada pengguna berbagi yang mengambil subject ini.',
  'lb.resetFilter': 'Atur ulang filter',
  'lb.metricPercent': '% progres',
  'lb.metricHelped': 'siswa dibantu',
  'lb.metricActive': 'aktivitas 30 hari',
  'lb.sectionsDone': '{done}/{total} bagian selesai',
  'lb.advisorFallback': 'Advisor terpilih',
  'lb.topThree': 'Tiga teratas',
  'lb.rest': 'Peringkat berikutnya',
  'myia.loading': 'Memuat My IA...',
  'myia.unavailableTitle': 'Ruang IA belum tersedia',
  'myia.unavailableCopy': 'Muat ulang halaman atau coba lagi nanti.',
  'myia.saving': 'Memperbarui data...',
  'myia.tabSummary': 'Ringkasan',
  'myia.tabFramework': 'Kerangka',
  'myia.tabSources': 'Sumber',
  'myia.tabMilestones': 'Milestone',
  'myia.subjectLabel': 'Subject IA — pilih 4 (wajib 1 dari Group 3, 4, dan 5)',
  'myia.saveSubjects': 'Simpan subject',
  'myia.commentsAlert': '{n} komentar advisor belum selesai · lihat kerangka',
  'myia.visibleTo': 'Terlihat oleh',
  'myia.onlyMe': 'Hanya saya',
  'myia.visibilityHint': 'Kamu bisa mengubah ini kapan saja.',
  'myia.updated': 'diperbarui',
  'myia.stageNow': 'Tahap saat ini',
  'myia.rqTitle': 'Research question',
  'myia.argDir': 'Arah argumen',
  'myia.history': 'Riwayat progres',
  'myia.frameworkComplete': 'Kelengkapan kerangka',
  'myia.printFramework': 'Cetak kerangka',
  'myia.frameworkTitle': 'Kerangka IA',
  'myia.frameworkIntro':
    'Empat bagian inti ini berlaku untuk semua subject IB. Isi tiap bagian mengikuti konvensi subject.',
  'myia.partsDone': '{done} dari {total} bagian',
  'myia.notFilled': 'Belum diisi.',
  'myia.emptyEvents': 'Belum ada riwayat. Aktivitas pertamamu akan muncul di sini.',
  'myia.sourceAdd': 'Tambah sumber',
  'myia.sourceTitle': 'Judul',
  'myia.sourceTitleRequired': 'Judul sumber wajib diisi.',
  'source.kind.book': 'Buku',
  'source.kind.article': 'Artikel',
  'source.kind.journal': 'Jurnal',
  'source.kind.web': 'Situs web',
  'source.kind.other': 'Lainnya',
  'source.status.to_read': 'Belum dibaca',
  'source.status.reading': 'Sedang dibaca',
  'source.status.read': 'Sudah dibaca',
  'myia.sourceAuthor': 'Penulis',
  'myia.sourceYear': 'Tahun',
  'myia.sourceKind': 'Jenis',
  'myia.sourceStatus': 'Status',
  'myia.addSource': 'Tambah sumber',
  'myia.sourcesRecorded': '{n} sumber tercatat',
  'myia.emptySources': 'Belum ada sumber. Tambahkan referensi pertamamu di bawah.',
  'myia.milestoneAdd': 'Tambah milestone',
  'myia.milestoneTitle': 'Judul',
  'myia.milestoneDate': 'Tanggal',
  'myia.addMilestone': 'Tambah milestone',
  'myia.emptyMilestones': 'Belum ada milestone. Tambahkan tenggat pertamamu di bawah.',
  'myia.done': 'Selesai',
  'myia.notYet': 'Belum',
  'myia.noDate': 'Tanpa tanggal',
  'myia.save': 'Simpan',
  'myia.delete': 'Hapus',
  'status.todo': 'Belum dimulai',
  'status.in_progress': 'Sedang dikerjakan',
  'status.done': 'Selesai',
  'onboarding.title': 'Lengkapi nama asli',
  'onboarding.sub':
    'Nama ini hanya terlihat oleh kamu pada versi ini. Gunakan nama asli minimal dua kata.',
  'onboarding.label': 'Nama asli',
  'onboarding.button': 'Simpan dan buka Dashboard',
  'onboarding.saving': 'Menyimpan...',
}

const EN: Dict = {
  'nav.dashboard': 'Dashboard',
  'nav.myia': 'My IA',
  'nav.subject': 'Subjects',
  'nav.leaderboard': 'Leaderboard',
  'role.student': 'Student',
  'menu.settings': 'Settings',
  'menu.logout': 'Log out',
  'login.tagline': 'Your private IA space for IB students.',
  'login.sub': 'Plan and keep your IA progress private.',
  'login.button': 'Sign in with Google',
  'login.busy': 'Opening Google...',
  'login.hint':
    'New accounts will be asked for their real name before the Dashboard opens.',
  'login.visualSub': '10 subjects · your 4 picks · progress that stays yours',
  'dash.greet.morning': 'Good morning',
  'dash.greet.afternoon': 'Good afternoon',
  'dash.greet.evening': 'Good evening',
  'dash.greet.night': 'Good evening',
  'dash.focus': 'Focus',
  'dash.next': 'Next step',
  'dash.deadline': 'Deadline',
  'dash.noDeadline': 'No deadline yet',
  'dash.progressTitle': 'IA progress',
  'dash.viewMyIa': 'View My IA',
  'dash.sources': 'Sources',
  'dash.privateTitle': 'Private space',
  'dash.privateCopy':
    'Your IA data stays private. Only you can read or change it.',
  'dash.shareTitle': 'Share progress',
  'dash.shareCopy':
    'When on, your name and progress appear on the Leaderboard.',
  'dash.shareOn': 'Turn sharing on',
  'dash.shareOff': 'Turn sharing off',
  'dash.history': 'Progress history',
  'dash.activityTitle': 'Last 7 days activity',
  'dash.activityEmpty': 'No activity this week yet.',
  'dash.emptyMilestones': 'No milestones yet. Add a deadline in My IA so nothing slips.',
  'dash.emptyEvents': 'No history yet. Your first activity will appear here.',
  'dash.milestones': 'Nearest deadlines',
  'dash.doneSummary': '{done} of {total} done',
  'dash.saving': 'Saving...',
  'dash.loading': 'Loading Dashboard...',
  'dash.unavailableTitle': 'IA space unavailable',
  'dash.unavailableCopy': 'Reload the page or try again later.',
  'settings.title': 'Settings',
  'settings.sub': 'Profile, appearance, privacy, and your session.',
  'settings.profile': 'Profile',
  'settings.name': 'Name',
  'settings.role': 'Role',
  'settings.email': 'Email',
  'settings.bioAdvisor': 'Advisor bio',
  'settings.profileHint':
    'Name is set on first sign-in. The advisor role is only for selected accounts.',
  'settings.appearance': 'Appearance',
  'settings.theme': 'Colour theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.systemNowLight': 'System (currently light)',
  'theme.systemNowDark': 'System (currently dark)',
  'settings.themeHint':
    'Saved on this device only. “System” follows your device setting.',
  'settings.language': 'Language',
  'settings.languageHint': 'Interface language on this device only.',
  'settings.privacy': 'Privacy',
  'settings.shareName': 'Show my progress on the leaderboard',
  'settings.shareDesc':
    'Your name, subjects, and progress percentage will be visible to other users on the Leaderboard.',
  'settings.subjectTitle': 'IA subjects',
  'settings.subjectDesc':
    'Pick exactly 4 subjects — at least 1 from Group 3, 1 from Group 4, and 1 from Group 5. Advisors in the same subject can view and comment on your IA.',
  'settings.saveSubjects': 'Save subjects',
  'settings.advisorTitle': 'Advisor',
  'settings.advisorActive':
    'You are an active advisor{subject}. Students in that subject can request feedback and chat with you.',
  'settings.advisorEligible':
    'Your account is selected to be an advisor. Add your bio and the subject you handle, then turn it on.',
  'settings.advisorInactive':
    'You are not an advisor yet. Only selected accounts can turn this on — if yours is selected, add your bio and subject, then activate.',
  'settings.bioLabel': 'Short bio',
  'settings.bioPlaceholder': 'Example: happy to help with RQs and IA structure',
  'settings.advisorSubjectLabel': 'Subject you handle',
  'settings.pickSubject': 'Pick a subject',
  'settings.activate': 'Turn advisor on',
  'settings.deactivate': 'Turn advisor off',
  'settings.openClientPage': 'Open Meet Your Client',
  'settings.sessionTitle': 'Session',
  'settings.sessionCopy':
    'Log out of this device. Your IA progress is saved and waits for your next sign-in.',
  'picker.required': 'at least 1 required',
  'picker.count': '{n}/4 selected',
  'picker.complete': 'complete',
  'picker.pickFour': 'Pick exactly 4 subjects ({n} so far).',
  'picker.missingGroup': 'At least 1 subject from {group} is required.',
  'advisor.subClient':
    'Clients in your subject — view their IA, leave comments, and reply to feedback requests.',
  'advisor.subEligible': 'One step away from your clients appearing here.',
  'advisor.subStudent':
    'Meet an advisor for your subject, request feedback, and chat.',
  'advisor.bannerTitle': 'Your account is selected as an advisor',
  'advisor.bannerCopy':
    'Turn it on in Settings to start seeing clients in the subject you handle.',
  'advisor.openSettings': 'Open Settings',
  'advisor.tabClient': 'Clients',
  'advisor.tabFind': 'Find an Advisor',
  'advisor.tabMine': 'My Requests',
  'advisor.tabInbox': 'Advisor Inbox',
  'advisor.tabChat': 'Chat',
  'advisor.available': 'Available advisors',
  'advisor.noAdvisors': 'No advisors yet.',
  'advisor.requestFeedback': 'Request feedback',
  'advisor.sendRequestTitle': 'Send a request',
  'advisor.messageLabel': 'Message',
  'advisor.sendRequest': 'Send request',
  'advisor.myRequests': 'My requests',
  'advisor.noRequests': 'No requests yet.',
  'advisor.openChat': 'Open chat',
  'advisor.inboxTitle': 'Advisor inbox',
  'advisor.noInbox': 'No incoming requests yet.',
  'advisor.accept': 'Accept',
  'advisor.decline': 'Decline',
  'advisor.chatTitle': 'Chat',
  'advisor.pickRequestChat': 'Pick an accepted request to open the chat.',
  'advisor.noMessages': 'No messages yet.',
  'advisor.send': 'Send',
  'advisor.statusPending': 'Waiting',
  'advisor.statusAccepted': 'Accepted',
  'advisor.statusRejected': 'Declined',
  'students.title': 'Clients who need you',
  'students.loading': 'Loading students...',
  'students.empty':
    'No clients in the same subject yet. New clients will appear here.',
  'students.readOnly':
    'Read-only. You can comment, but not change the content.',
  'students.openComments': '{n} open comments',
  'students.parts': 'sections',
  'students.commentFor': 'Comment on {title}',
  'students.sendComment': 'Send comment',
  'students.markDone': 'Mark resolved',
  'students.reopen': 'Reopen',
  'students.resolved': 'Resolved',
  'students.notFilled': 'Not filled yet.',
  'subjects.title': 'Subjects',
  'subjects.sub':
    'Pick your IB subject, then open its template, guides, and RQ help.',
  'subjects.tileSub': 'Template, guides, and RQ help',
  'subjects.open': 'Open',
  'subject.notFound': 'Subject not found',
  'subject.groupLine': 'Group {group}. Template, guides, framework, and RQ help.',
  'subject.tabTemplate': 'Template',
  'subject.tabGuides': 'Guides',
  'subject.tabFramework': 'Framework & Draft',
  'subject.tabRq': 'RQ',
  'subject.openTemplate': 'Open the template document',
  'subject.openGuide': 'Open the guide document',
  'subject.placeholderHint': 'Replace the placeholder link with your own Google Docs file.',
  'subject.frameworkTitle': 'Framework & Draft',
  'subject.frameworkCopy':
    'Open My IA to fill in the basic framework. Add your Google Docs draft link here.',
  'subject.openFramework': 'Open Framework',
  'subject.draftLabel': 'Google Docs draft link',
  'subject.saveDraft': 'Save draft link',
  'subject.draftPrefix': 'Draft',
  'subject.rqTitle': 'Research question',
  'subject.rqLabel': 'Your RQ',
  'subject.ideaLabel': 'Initial idea',
  'subject.ideaPlaceholder': 'Write ideas, topics, or data you already have.',
  'subject.noRqLabel': "I don't have an RQ yet",
  'subject.rqHowTo': 'How to find your RQ (IB)',
  'subject.rqExamplesTitle': 'Strong RQ examples',
  'subject.rqExamplesHint':
    'Illustrations of strong RQ patterns — form your own RQ from your context and data.',
  'subject.saveRq': 'Save RQ',
  'subject.credit': 'Background photo: {credit}',
  'lb.sub': 'Live rankings from users who choose to share their progress.',
  'lb.catProgress': 'Highest Progress',
  'lb.catAdvisors': 'Top Advisors',
  'lb.catActive': 'Most Active',
  'lb.allSubjects': 'All subjects',
  'lb.sort': 'Sort',
  'lb.sortProgressOverall': 'Highest progress',
  'lb.sortName': 'Name A–Z',
  'lb.sortCompleted': 'Most sections done',
  'lb.sortHelped': 'Most students helped',
  'lb.sortOverall': 'Highest IA progress',
  'lb.sortEvents': 'Most active in 30 days',
  'lb.loading': 'Loading leaderboard…',
  'lb.tryAgain': 'Try again',
  'lb.errorTitle': 'Leaderboard could not be loaded',
  'lb.emptyTitle': 'The leaderboard is empty',
  'lb.emptyCopy':
    'Nobody is sharing their progress yet. Be the first to appear here.',
  'lb.emptyCta': 'Turn on progress sharing',
  'lb.emptyAdvisorsTitle': 'No active advisors yet',
  'lb.emptyAdvisorsCopy':
    'Top advisors will appear here once selected advisors help students.',
  'lb.emptyAdvisorsCta': 'Open the advisor page',
  'lb.filteredTitle': 'Nothing for {subject} yet',
  'lb.filteredCopy': 'No sharing users have picked this subject yet.',
  'lb.resetFilter': 'Reset filter',
  'lb.metricPercent': '% progress',
  'lb.metricHelped': 'students helped',
  'lb.metricActive': 'activity in 30 days',
  'lb.sectionsDone': '{done}/{total} sections done',
  'lb.advisorFallback': 'Selected advisor',
  'lb.topThree': 'Top three',
  'lb.rest': 'Next rankings',
  'myia.loading': 'Loading My IA...',
  'myia.unavailableTitle': 'IA space unavailable',
  'myia.unavailableCopy': 'Reload the page or try again later.',
  'myia.saving': 'Updating data...',
  'myia.tabSummary': 'Summary',
  'myia.tabFramework': 'Framework',
  'myia.tabSources': 'Sources',
  'myia.tabMilestones': 'Milestones',
  'myia.subjectLabel': 'IA subjects — pick 4 (at least 1 from Group 3, 4, and 5)',
  'myia.saveSubjects': 'Save subjects',
  'myia.commentsAlert': '{n} advisor comments unfinished · view framework',
  'myia.visibleTo': 'Visible to',
  'myia.onlyMe': 'Only me',
  'myia.visibilityHint': 'You can change this anytime.',
  'myia.updated': 'updated',
  'myia.stageNow': 'Current stage',
  'myia.rqTitle': 'Research question',
  'myia.argDir': 'Argument direction',
  'myia.history': 'Progress history',
  'myia.frameworkComplete': 'Framework completion',
  'myia.printFramework': 'Print framework',
  'myia.frameworkTitle': 'IA Framework',
  'myia.frameworkIntro':
    'These four core sections apply to every IB subject. Fill each one following your subject conventions.',
  'myia.partsDone': '{done} of {total} sections',
  'myia.notFilled': 'Not filled yet.',
  'myia.emptyEvents': 'No history yet. Your first activity will appear here.',
  'myia.sourceAdd': 'Add a source',
  'myia.sourceTitle': 'Title',
  'myia.sourceTitleRequired': 'A source title is required.',
  'source.kind.book': 'Book',
  'source.kind.article': 'Article',
  'source.kind.journal': 'Journal',
  'source.kind.web': 'Website',
  'source.kind.other': 'Other',
  'source.status.to_read': 'To read',
  'source.status.reading': 'Reading',
  'source.status.read': 'Read',
  'myia.sourceAuthor': 'Author',
  'myia.sourceYear': 'Year',
  'myia.sourceKind': 'Kind',
  'myia.sourceStatus': 'Status',
  'myia.addSource': 'Add source',
  'myia.sourcesRecorded': '{n} sources recorded',
  'myia.emptySources': 'No sources yet. Add your first reference below.',
  'myia.milestoneAdd': 'Add a milestone',
  'myia.milestoneTitle': 'Title',
  'myia.milestoneDate': 'Date',
  'myia.addMilestone': 'Add milestone',
  'myia.emptyMilestones': 'No milestones yet. Add your first deadline below.',
  'myia.done': 'Done',
  'myia.notYet': 'Not yet',
  'myia.noDate': 'No date',
  'myia.save': 'Save',
  'myia.delete': 'Delete',
  'status.todo': 'Not started',
  'status.in_progress': 'In progress',
  'status.done': 'Done',
  'onboarding.title': 'Complete your real name',
  'onboarding.sub':
    'This name is only visible to you in this version. Use your real name, at least two words.',
  'onboarding.label': 'Real name',
  'onboarding.button': 'Save and open Dashboard',
  'onboarding.saving': 'Saving...',
}

const STR: Record<Lang, Dict> = { id: ID, en: EN }

export type StrKey = keyof typeof ID

function translate(
  lang: Lang,
  key: string,
  vars?: Record<string, string | number>,
): string {
  let text = STR[lang][key] ?? ID[key] ?? key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
  }
  return text
}

interface LangContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: StrKey, vars?: Record<string, string | number>) => string
}

const LangContext = createContext<LangContextValue>({
  lang: 'id',
  setLang: () => {},
  t: (key, vars) => translate('id', key, vars),
})

const STORAGE_KEY = 'lkpd9-lang'

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'id'
    } catch {
      return 'id'
    }
  })

  useEffect(() => {
    try {
      document.documentElement.lang = lang
    } catch {
      // Non-browser environment (tests); language still applies in memory.
    }
  }, [lang])

  function setLang(next: Lang) {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Preference just will not persist.
    }
  }

  return (
    <LangContext.Provider
      value={{ lang, setLang, t: (key, vars) => translate(lang, key, vars) }}
    >
      {children}
    </LangContext.Provider>
  )
}

export function useLang(): LangContextValue {
  return useContext(LangContext)
}
