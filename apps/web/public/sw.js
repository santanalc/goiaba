// Só o lembrete. Não guarda página nem dado nenhum: o app continua precisando de internet.
// O aviso chega vazio. O texto fica aqui e não diz de que assunto se trata, porque aparece na tela bloqueada.
self.addEventListener('push', (e) => e.waitUntil(self.registration.showNotification('Goiaba', { body: 'Como ficou o dia?', tag: 'lembrete', icon: '/icone-192.png' })))
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(([aberta]) => (aberta ? aberta.focus() : self.clients.openWindow('/'))))
})
