// React Native's Alert does nothing on web, so use the browser's own dialogs.
export const Alert = {
  alert(title, message, buttons = []) {
    const text = message ? `${title}\n\n${message}` : title;
    const cancel = buttons.find((b) => b.style === 'cancel');
    const action = buttons.find((b) => b !== cancel);
    if (cancel) (window.confirm(text) ? action : cancel)?.onPress?.();
    else {
      window.alert(text);
      action?.onPress?.();
    }
  },
};
