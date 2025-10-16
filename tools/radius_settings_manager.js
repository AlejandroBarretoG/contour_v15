// tools/radius_settings_manager.js
(function() {
    'use strict';
    window.ContourTools = window.ContourTools || {};

    class RadiusSettingsManager {
        constructor() {
            this.dom = {
                container: document.getElementById('radius-group'),

                // Inputs para el eje X (Top Left, Top Right, Bottom Right, Bottom Left)
                inputTLX: document.getElementById('input-tl-x'),
                inputTRX: document.getElementById('input-tr-x'),
                inputBRX: document.getElementById('input-br-x'),
                inputBLX: document.getElementById('input-bl-x'),

                // Inputs para el eje Y (Top Left, Top Right, Bottom Right, Bottom Left)
                inputTLY: document.getElementById('input-tl-y'),
                inputTRY: document.getElementById('input-tr-y'),
                inputBRY: document.getElementById('input-br-y'),
                inputBLY: document.getElementById('input-bl-y'),
            };
            this.state = { rX: [50, 50, 50, 50], rY: [50, 50, 50, 50] };
            this._initEventListeners();
        }

        update(state) {
            this.state.rX = state.rX || [0, 0, 0, 0];
            this.state.rY = state.rY || [0, 0, 0, 0];
            this.render();
        }

        render() {
            if (!this.dom.container) return;

            // Actualizar inputs del eje X
            this.dom.inputTLX.value = this.state.rX[0];
            this.dom.inputTRX.value = this.state.rX[1];
            this.dom.inputBRX.value = this.state.rX[2];
            this.dom.inputBLX.value = this.state.rX[3];

            // Actualizar inputs del eje Y
            this.dom.inputTLY.value = this.state.rY[0];
            this.dom.inputTRY.value = this.state.rY[1];
            this.dom.inputBRY.value = this.state.rY[2];
            this.dom.inputBLY.value = this.state.rY[3];
        }

        _initEventListeners() {
            if (!this.dom.container) return;

            // Escuchar cambios en todos los inputs numéricos dentro del grupo
            this.dom.container.addEventListener('change', e => {
                const target = e.target;
                if (target.type === 'number' && target.dataset.prop && target.dataset.index) {
                    this._handleRadiusChange(target);
                }
            });

            // Opcional: Escuchar 'input' para una actualización más rápida (mientras se arrastra/escribe)
            this.dom.container.addEventListener('input', e => {
                const target = e.target;
                if (target.type === 'number' && target.dataset.prop && target.dataset.index) {
                    this._handleRadiusChange(target, true);
                }
            });
        }

        _handleRadiusChange(inputElement, isInputEvent = false) {
            const prop = inputElement.dataset.prop; // 'rX' o 'rY'
            const index = parseInt(inputElement.dataset.index, 10); // 0, 1, 2, 3
            let value = parseFloat(inputElement.value);

            // Asegurar que el valor esté entre 0 y 100
            value = Math.max(0, Math.min(100, value));
            inputElement.value = value; // Corregir el valor en el input si se excedió

            // Actualizar la matriz local de estado
            let newRX = [...this.state.rX];
            let newRY = [...this.state.rY];

            if (prop === 'rX') {
                newRX[index] = value;
            } else if (prop === 'rY') {
                newRY[index] = value;
            }

            // Notificar al estado central
            this._dispatchEvent('settingChange', {
                setting: 'radius',
                value: { rX: newRX, rY: newRY },
                // Opcional: Añadir un flag para eventos de arrastre si es necesario en app.js
                isInputEvent 
            });
        }

        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.dom.container.dispatchEvent(event);
        }
    }

    window.ContourTools.RadiusSettingsManager = RadiusSettingsManager;
})();