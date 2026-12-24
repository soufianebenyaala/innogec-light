/* Démonstration « Essayez avec vos mots ». */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { demo, form } = INNOGEC_CONFIG;
  const choices = { color: demo.colors[0].value };

  function render() {
    InstancePreview.render(byId('demo-preview'), {
      ...choices, name: 'CHU Exemple', language: 'fr', visitAlerts: true, dateFormat: form.dateFormats[0],
    });
  }

  function createChoice(name, value, label, checked) {
    const input = createElement('input', { attributes: { type: 'radio', name: `demo-${name}`, value } });
    input.checked = checked;
    input.addEventListener('change', () => {
      choices[name] = value;
      render();
    });
    return createElement('label', { className: 'choice' }, input, createElement('span', { text: label }));
  }

  const createGroup = (legend, items) => createElement('fieldset', { className: 'choices' }, createElement('legend', { text: legend }), ...items);

  const groups = demo.words.map(({ field, legend, options }) => {
    [choices[field]] = options;
    return createGroup(legend, options.map((option, index) => createChoice(field, option, option, index === 0)));
  });
  const swatches = demo.colors.map(({ value, label }, index) => {
    const choice = createChoice('color', value, label, index === 0);
    choice.classList.add('choice--color');
    choice.style.setProperty('--swatch', value);
    return choice;
  });
  byId('demo-choices').append(...groups, createGroup('Votre couleur', swatches));
  byId('demo-apply').addEventListener('click', () => RequestForm.applyWording(choices));
  render();
})();
