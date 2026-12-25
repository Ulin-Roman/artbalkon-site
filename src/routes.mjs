import {readFile} from 'node:fs/promises';
import {esc} from './components.mjs';

export const redirects = [
  {path: '/balkon-pod-klyuch/', target: '/', label: 'Балконы и лоджии под ключ — теперь на главной странице'},
  {path: '/krysha-nad-balkonom/', target: '/#complex-options', label: 'Крыша над балконом — только в составе проекта под ключ'},
  {path: '/mebel-dlya-balkona/', target: '/#complex-options', label: 'Мебель для балкона или лоджии — только в составе проекта под ключ'},
  {path: '/elektrika-na-balkone/', target: '/#complex-options', label: 'Электрика и освещение — только в составе проекта под ключ'},
  {path: '/osteklenie-lodzhii/', target: '/osteklenie-balkonov/', label: 'Остекление балконов и лоджий в Москве и Московской области'},
  {path: '/uteplenie-lodzhii/', target: '/uteplenie-balkonov/', label: 'Утепление балконов и лоджий в Москве и Московской области'},
  {path: '/otdelka-lodzhii/', target: '/otdelka-balkonov/', label: 'Отделка балконов и лоджий в Москве и Московской области'},
  {path: '/remont-balkonov/', target: '/osteklenie-i-otdelka-balkonov/', label: 'Остекление и отделка балконов и лоджий'},
  {path: '/lodzhiya-pod-klyuch/', target: '/', label: 'Балконы и лоджии под ключ в Москве и Московской области'},
  {path: '/holodnoe-osteklenie-lodzhii/', target: '/holodnoe-osteklenie/', label: 'Холодное остекление балконов и лоджий в Москве и Московской области'},
  {path: '/teploe-osteklenie-lodzhii/', target: '/teploe-osteklenie/', label: 'Тёплое остекление балконов и лоджий в Москве и Московской области'},
  {path: '/panoramnoe-osteklenie-lodzhii/', target: '/panoramnoe-osteklenie/', label: 'Панорамное остекление балконов и лоджий в Москве и Московской области'},
  {path: '/nashi-raboty/', target: '/#before-after', label: 'Наши работы — в портфолио на главной странице'},
  {path: '/nashi-raboty/lodzhiya-v-golubom/', target: '/#before-after', label: 'Наши работы — в портфолио на главной странице'},
  {path: '/nashi-raboty/lodzhiya-na-anohina/', target: '/#before-after', label: 'Наши работы — в портфолио на главной странице'},
  {path: '/nashi-raboty/lodzhiya-v-himkah/', target: '/#before-after', label: 'Наши работы — в портфолио на главной странице'},
];

export async function documents(page, company) {
  const privacy=(await readFile('src/privacy.html','utf8')).replaceAll('{{SITE_URL}}',esc(company.origin.replace(/\/$/,''))).replaceAll('{{SITE_LABEL}}',esc(company.origin.replace(/^https?:\/\//,'').replace(/\/$/,'')));
  page('/privacy/',`<article class="container legal"><p class="eyebrow">ДОКУМЕНТЫ</p><h1>Политика конфиденциальности</h1>${privacy}</article>`,{title:'Политика конфиденциальности — ArtBalkon',description:'Политика обработки персональных данных посетителей сайта ArtBalkon: цели обработки, права пользователей, защита данных и контакты оператора.',noindex:true});
  page('/consent/',`<article class="container legal"><p class="eyebrow">ДОКУМЕНТЫ</p><h1>Согласие на обработку персональных данных</h1><p>Отправляя форму с отмеченным полем согласия, я разрешаю ${esc(company.operator)} обрабатывать предоставленные мной имя, номер телефона и сведения о заявке для связи со мной, подготовки расчёта и обсуждения заказа.</p><p>Обработка включает сбор, запись, систематизацию, накопление, хранение, уточнение, использование и удаление указанных данных. Данные об источнике перехода и рекламные метки используются для определения источника заявки.</p><p>Согласие действует до достижения целей обработки или его отзыва. Я могу отозвать согласие по электронной почте <a href="mailto:${company.privacyEmail}">${company.privacyEmail}</a>, указав в теме «Отзыв согласия на обработку персональных данных».</p><p>Подробные условия изложены в <a href="/privacy/">политике конфиденциальности</a>.</p></article>`,{title:'Согласие на обработку персональных данных — ArtBalkon',description:'Условия согласия на обработку персональных данных при отправке заявки в ArtBalkon: состав данных, цели обработки, срок действия и порядок отзыва.',noindex:true});
  page('/404.html', '<section class="section container legal"><p class="eyebrow">404</p><h1>Такой страницы нет</h1><p class="explanatory-subtitle">Вернитесь на главную — там услуги, цены и наши работы.</p><a class="button" href="/">На главную ↗</a></section>',{title:'Страница не найдена — ArtBalkon',description:'Запрошенная страница не найдена. Перейдите на главную страницу ArtBalkon.',noindex:true});
}
