/*jslint browser */
"use strict";

// Вставьте адрес своей формы из Formcarry → Setup.
const FORM_URL = "https://formcarry.com/s/4x2_YLzL_5h";
const STORAGE_KEY = "task8-feedback-draft";

function init() {
    const popup = document.getElementById("popup");
    const form = document.getElementById("contact");
    const fields = document.getElementById("fields");
    const send = document.getElementById("send");
    const status = document.getElementById("status");
    const names = ["name", "email", "phone", "organization", "message"];
    let busy = false;

    function notice(text, error) {
        status.textContent = text;
        status.className = error ? "error" : "";
    }

    function save() {
        const draft = {};
        names.forEach(function (name) {
            draft[name] = form.elements[name].value;
        });
        draft.consent = form.elements.consent.checked;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
        } catch (error) {
            notice("Браузер не разрешает сохранить черновик.", true);
        }
    }

    function restore() {
        try {
            const draft = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (draft && typeof draft === "object") {
                names.forEach(function (name) {
                    if (typeof draft[name] === "string") {
                        form.elements[name].value = draft[name];
                    }
                });
                form.elements.consent.checked = draft.consent === true;
            }
        } catch (error) {
            notice("Не удалось восстановить черновик.", true);
        }
    }

    function syncPopup() {
        if (location.hash === "#feedback") {
            if (!popup.open) {
                popup.showModal();
            }
        } else if (popup.open) {
            popup.close();
        }
    }

    function openPopup() {
        if (location.hash !== "#feedback") {
            history.pushState({feedback: true}, "", "#feedback");
        }
        syncPopup();
    }

    function closePopup() {
        if (history.state && history.state.feedback) {
            history.back();
        } else {
            history.replaceState(null, "", location.pathname + location.search);
            syncPopup();
        }
    }

    async function submit(event) {
        event.preventDefault();
        if (busy || !form.reportValidity()) {
            return;
        }
        if (!/^https:\/\/formcarry\.com\/s\/[A-Za-z0-9_-]+$/.test(FORM_URL)) {
            notice("Отправка пока не настроена. Черновик сохранён.", true);
            save();
            return;
        }
        const data = new FormData(form);
        busy = true;
        fields.disabled = true;
        send.disabled = true;
        notice("Отправляем сообщение…", false);
        const controller = new AbortController();
        const timeout = setTimeout(function () {
            controller.abort();
        }, 20000);
        try {
            const response = await fetch(FORM_URL, {
                method: "POST",
                headers: {Accept: "application/json"},
                body: data,
                signal: controller.signal
            });
            const result = await response.json();
            if (!response.ok || result.code !== 200) {
                throw new Error("Server rejected submission");
            }
            form.reset();
            try {
                localStorage.removeItem(STORAGE_KEY);
                notice("Сообщение отправлено. Спасибо!", false);
            } catch (error) {
                notice("Сообщение отправлено. Браузер не позволил очистить черновик.", false);
            }
        } catch (error) {
            notice("Отправка не подтверждена. Данные сохранены, попробуйте позже.", true);
        } finally {
            clearTimeout(timeout);
            busy = false;
            fields.disabled = false;
            send.disabled = false;
        }
    }

    document.getElementById("open").addEventListener("click", openPopup);
    document.getElementById("close").addEventListener("click", closePopup);
    popup.addEventListener("cancel", function (event) {
        event.preventDefault();
        closePopup();
    });
    window.addEventListener("popstate", syncPopup);
    window.addEventListener("hashchange", syncPopup);
    form.addEventListener("input", save);
    form.addEventListener("change", save);
    form.addEventListener("submit", submit);
    restore();
    syncPopup();
}

document.addEventListener("DOMContentLoaded", init);
