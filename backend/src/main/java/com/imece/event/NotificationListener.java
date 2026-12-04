package com.imece.event;

import com.imece.dto.Notification;
import com.imece.entity.enums.NotificationType;
import com.imece.entity.enums.Role;
import com.imece.service.NotificationService;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.format.DateTimeFormatter;
import java.util.List;

// Turns business events into e-mails. The services only publish events and know nothing
// about mail. @TransactionalEventListener runs after the publishing transaction commits
// (the default phase), so a rolled-back action sends nothing; @Async moves the work to a
// mail thread, so the HTTP response does not wait for Brevo.
@Component
public class NotificationListener {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");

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

    @Async
    @TransactionalEventListener
    public void onPasswordResetRequested(PasswordResetRequestedEvent event) {
        notificationService.send(new Notification(
                event.userId(), event.email(), event.fullName(), NotificationType.PASSWORD_RESET,
                "Şifre sıfırlama bağlantın", "Şifreni sıfırla",
                List.of("Hesabın için şifre sıfırlama isteği aldık. Aşağıdaki bağlantı 30 dakika geçerli ve bir kez kullanılabilir.",
                        "Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez."),
                "Yeni şifre belirle", event.resetUrl()));
    }

    // Two separate mails: the volunteer gets a receipt, the organization gets a to-do.
    @Async
    @TransactionalEventListener
    public void onApplicationSubmitted(ApplicationSubmittedEvent event) {
        String title = quoted(event.projectTitle());
        notificationService.send(new Notification(
                event.volunteerId(), event.volunteerEmail(), event.volunteerName(),
                NotificationType.APPLICATION_RECEIVED,
                "Başvurun alındı: " + event.projectTitle(), "Başvurun alındı",
                List.of(event.organizationName() + " kuruluşunun " + title + " projesine başvurun alındı.",
                        "Kuruluş başvurunu değerlendirdiğinde sana e-postayla haber vereceğiz."),
                null, null));
        notificationService.send(new Notification(
                event.organizationUserId(), event.organizationEmail(), event.organizationContactName(),
                NotificationType.APPLICATION_RECEIVED,
                "Yeni başvuru: " + event.projectTitle(), "Yeni başvuru",
                List.of(event.volunteerName() + ", " + title + " projenize başvurdu.",
                        "Başvuruyu kuruluş panelinizdeki Başvurular sayfasından onaylayabilir ya da reddedebilirsiniz."),
                null, null));
    }

    @Async
    @TransactionalEventListener
    public void onApplicationDecided(ApplicationDecidedEvent event) {
        String title = quoted(event.projectTitle());
        List<String> paragraphs;
        String subject;
        if (event.approved()) {
            subject = "Başvurun onaylandı: " + event.projectTitle();
            paragraphs = List.of(
                    event.organizationName() + ", " + title + " projesine başvurunu onayladı.",
                    "Proje " + event.projectStartDate().format(DATE) + " tarihinde başlıyor. "
                            + "Başlamadan bir gün önce sana hatırlatma e-postası göndereceğiz.");
        } else {
            subject = "Başvurun sonuçlandı: " + event.projectTitle();
            paragraphs = event.rejectionReason() == null
                    ? List.of(event.organizationName() + ", " + title + " projesine başvurunu bu sefer kabul edemedi.")
                    : List.of(event.organizationName() + ", " + title + " projesine başvurunu bu sefer kabul edemedi.",
                            "Kuruluşun notu: " + event.rejectionReason());
        }
        notificationService.send(new Notification(
                event.volunteerId(), event.volunteerEmail(), event.volunteerName(),
                NotificationType.APPLICATION_DECIDED, subject,
                event.approved() ? "Başvurun onaylandı" : "Başvurun sonuçlandı", paragraphs, null, null));
    }

    @Async
    @TransactionalEventListener
    public void onCertificateIssued(CertificateIssuedEvent event) {
        // 5.0 becomes "5,0", matching the certificate page.
        String hours = event.totalHours().toPlainString().replace('.', ',');
        notificationService.send(new Notification(
                event.volunteerId(), event.volunteerEmail(), event.volunteerName(),
                NotificationType.CERTIFICATE_READY,
                "Katılım belgen hazır: " + event.projectTitle(), "Katılım belgen hazır",
                List.of(event.organizationName() + ", " + quoted(event.projectTitle()) + " projesindeki "
                                + hours + " saatlik katılımın için belgeni oluşturdu.",
                        "Belge kodun: " + event.code() + ". Belgeyi aşağıdaki bağlantıdan görüntüleyebilir, "
                                + "yazdırabilir ve paylaşabilirsin."),
                "Belgeyi görüntüle", event.url()));
    }

    @Async
    @TransactionalEventListener
    public void onOrganizationDecided(OrganizationDecidedEvent event) {
        String name = quoted(event.organizationName());
        List<String> paragraphs;
        if (event.approved()) {
            paragraphs = List.of(name + " kuruluş hesabınız yönetici tarafından onaylandı.",
                    "Artık proje oluşturup yayınlayabilir, gönüllü başvurularını yönetebilirsiniz.");
        } else if (event.rejectionReason() == null) {
            paragraphs = List.of(name + " kuruluş hesabınız yönetici tarafından onaylanmadı.");
        } else {
            paragraphs = List.of(name + " kuruluş hesabınız yönetici tarafından onaylanmadı.",
                    "Yöneticinin notu: " + event.rejectionReason());
        }
        notificationService.send(new Notification(
                event.userId(), event.email(), event.contactName(), NotificationType.ORG_DECIDED,
                event.approved() ? "Kuruluş hesabınız onaylandı" : "Kuruluş başvurunuz sonuçlandı",
                event.approved() ? "Hesabınız onaylandı" : "Başvurunuz sonuçlandı",
                paragraphs, null, null));
    }

    // One mail per recipient, each logged on its own: a failure for one volunteer does not
    // stop the others, because NotificationService.send never throws for a Brevo error.
    @Async
    @TransactionalEventListener
    public void onProjectCancelled(ProjectCancelledEvent event) {
        List<String> paragraphs = List.of(
                event.organizationName() + ", " + event.projectStartDate().format(DATE) + " tarihinde başlayacak olan "
                        + quoted(event.projectTitle()) + " projesini iptal etti.",
                "Bu proje için başvurun ya da katılımın artık geçerli değil. Başka projeleri keşfetmeye devam edebilirsin.");
        for (ProjectCancelledEvent.Recipient recipient : event.recipients()) {
            notificationService.send(new Notification(
                    recipient.userId(), recipient.email(), recipient.name(), NotificationType.PROJECT_CANCELLED,
                    "Proje iptal edildi: " + event.projectTitle(), "Proje iptal edildi",
                    paragraphs, null, null));
        }
    }

    @Async
    @TransactionalEventListener
    public void onReminderDue(ReminderDueEvent event) {
        notificationService.send(new Notification(
                event.volunteerId(), event.volunteerEmail(), event.volunteerName(), NotificationType.REMINDER,
                "Yarın görüşüyoruz: " + event.projectTitle(), "Projen yarın başlıyor",
                List.of(event.organizationName() + " kuruluşunun " + quoted(event.projectTitle()) + " projesi yarın, "
                                + event.projectStartDate().format(DATE) + " tarihinde başlıyor.",
                        "Adres: " + event.projectAddress() + ", " + event.projectCity(),
                        "Katılamayacaksan kuruluşa haber vermeyi unutma. Katkın için şimdiden teşekkürler!"),
                null, null));
    }

    private static String quoted(String text) {
        return "\"" + text + "\"";
    }
}
