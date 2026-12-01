package com.imece.event;

import com.imece.dto.Notification;
import com.imece.entity.enums.NotificationType;
import com.imece.entity.enums.Role;
import com.imece.service.NotificationService;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

// Turns business events into e-mails. The services only publish events and know nothing
// about mail. @TransactionalEventListener runs after the publishing transaction commits
// (the default phase), so a rolled-back action sends nothing; @Async moves the work to a
// mail thread, so the HTTP response does not wait for Brevo.
@Component
public class NotificationListener {

    private final NotificationService notificationService;

    public NotificationListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Async
    @TransactionalEventListener
    public void onUserRegistered(UserRegisteredEvent event) {
        List<String> paragraphs = event.role() == Role.ORGANIZATION
                ? List.of(
                        "\"" + event.organizationName() + "\" adına kuruluş hesabınız oluşturuldu.",
                        "Hesabınız yönetici onayından sonra proje yayınlayabilir. Onay sonucunu size e-postayla bildireceğiz.")
                : List.of(
                        "İmece hesabın oluşturuldu.",
                        "Projeleri keşfedip başvurabilir, katıldığın projelerde çalıştığın saatleri kaydedebilirsin.");
        notificationService.send(new Notification(
                event.userId(), event.email(), event.fullName(), NotificationType.WELCOME,
                "İmece'ye hoş geldiniz", "Hoş geldiniz!", paragraphs, null, null));
    }
}
