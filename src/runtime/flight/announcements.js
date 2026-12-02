        // AI-31: Eski yarışın duyuru zamanlayıcısı yeni yarış ekranına dokunamaz.
        let centerAnnouncementTimeout = null;
        function cancelCenterAnnouncement() {
            if (centerAnnouncementTimeout !== null) {
                clearTimeout(centerAnnouncementTimeout);
                centerAnnouncementTimeout = null;
            }
        }
        function showCenterAnnouncement(sub, title) {
            cancelCenterAnnouncement();
            const box = document.getElementById('center-msg');
            document.getElementById('center-msg-sub').textContent = sub;
            document.getElementById('center-msg-title').textContent = title;
            box.style.opacity = '1';
            box.style.transform = 'scale(1)';
            centerAnnouncementTimeout = setTimeout(() => {
                centerAnnouncementTimeout = null;
                // Yarış bitiş ekranı başka bir duyuruyla kapatılmaz.
                if (!state.running || state.finished) return;
                box.style.opacity = '0';
                box.style.transform = 'scale(0.9)';
            }, 2400);
        }

