import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import './ui/styles.css';
import { t } from './i18n';
import { track } from './services/analytics';
import { App } from './ui/app';
import { button, h } from './ui/dom';

const root = document.getElementById('app')!;

function fail(): void {
  track('error');
  if (document.querySelector('.error-box')) return;
  document.body.append(h('div', { class: 'overlay error-box', role: 'alertdialog' },
    h('div', { class: 'sheet' }, h('h1', {}, t('errorTitle')), h('p', {}, t('errorBody')), button(t('retry'), () => location.reload(), 'btn primary'))));
}

window.addEventListener('error', fail);
window.addEventListener('unhandledrejection', fail);

const app = new App(root);
app.start();

if (import.meta.env.MODE === 'test') Object.assign(window, { __mt: () => app.debugView(), __arcade: () => app.debugArcade(), __logic: () => app.debugLogic() });
