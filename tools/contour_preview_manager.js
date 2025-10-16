// tools/contour_preview_manager.js
(function() {
    'use strict';
    window.ContourTools = window.ContourTools || {};

    class ContourPreviewManager {
        constructor(wrapperElement, previewElement, overlayElement) {
            this.dom = {
                wrapper: wrapperElement,
                preview: previewElement,
                overlay: overlayElement,
            };
            this.state = null;
            this.isDragging = false;
            this._initEventListeners();
        }

        update(state) {
            this.state = state;
            this.renderVisualizers();
        }

        renderVisualizers() {
            // Si no hay estado, overlay, o showVisualizer es false, limpiamos y salimos.
            if (!this.state || !this.dom.overlay || !this.state.showVisualizer) {
                 if (this.dom.overlay) {
                     this.dom.overlay.innerHTML = '';
                     this.dom.overlay.classList.remove('draggable');
                 }
                 return;
            }

            this.dom.overlay.innerHTML = '';
            this.dom.overlay.classList.remove('draggable');
            
            const { shapeType, superellipseValue, simpleBorderRadius } = this.state;
            
            if (['rounded', 'radius-contour', 'superellipse'].includes(shapeType)) {
                 this.dom.overlay.classList.add('draggable'); 
            }
            
            if (shapeType === 'rounded' || shapeType === 'radius-contour') {
                const grid = document.createElement('div');
                grid.className = 'radius-grid-overlay';
                for (let i = 0; i < 9; i++) {
                    const cell = document.createElement('div');
                    cell.className = 'grid-cell';
                    cell.dataset.index = i;
                    grid.appendChild(cell);
                }
                this.dom.overlay.appendChild(grid);
            } 
            // NUEVO: Visualizador para Superelipse
            else if (shapeType === 'superellipse') {
                const sketchGrid = document.createElement('div');
                sketchGrid.className = 'sketch-grid';
                sketchGrid.id = 'superellipse-sketch-grid'; 

                // Línea Horizontal (Radio - Y-axis)
                const hLine = document.createElement('div');
                hLine.className = 'sketch-grid-line horizontal';
                hLine.id = 'se-h-line';
                // Posición inicial basada en el radio
                const initialY = simpleBorderRadius / 1.5; 
                hLine.style.top = `${initialY}%`;
                
                // Línea Vertical (Curvatura - X-axis)
                const vLine = document.createElement('div');
                vLine.className = 'sketch-grid-line vertical';
                vLine.id = 'se-v-line';
                // Posición inicial basada en la curvatura
                const initialX = 50 + superellipseValue * 10;
                vLine.style.left = `${initialX}%`;
                
                sketchGrid.append(hLine, vLine);
                this.dom.overlay.appendChild(sketchGrid);
            }
        }

        _initEventListeners() {
            this.dom.overlay.addEventListener('mousedown', e => {
                // Verificar showVisualizer antes de iniciar el arrastre
                if (!this.state || !this.state.showVisualizer || !this.dom.overlay.classList.contains('draggable')) return;
                
                const rect = this.dom.wrapper.getBoundingClientRect(); 
                const target = e.target;
                const isRadiusMode = this.state.shapeType === 'rounded' || this.state.shapeType === 'radius-contour';

                if (target.classList.contains('grid-cell') && isRadiusMode) {
                    e.preventDefault();
                    this._startDrag(e, rect, target);
                }
                else if (this.state.shapeType === 'superellipse') {
                    e.preventDefault();
                    this._startDrag(e, rect, null);
                }
            });
        }

        _startDrag(e, rect, target) {
            this.isDragging = true;
            
            let dragType;
            if (target && target.classList.contains('grid-cell')) {
                dragType = 'radius-grid';
            } else {
                dragType = 'superellipse-area';
            }
            
            const index = target ? parseInt(target.dataset.index, 10) : null;
            
            const onMouseMove = (moveEvent) => {
                let x = Math.max(0, Math.min(100, ((moveEvent.clientX - rect.left) / rect.width) * 100));
                let y = Math.max(0, Math.min(100, ((moveEvent.clientY - rect.top) / rect.height) * 100));
                
                switch(dragType) {
                    case 'superellipse-area':
                        this._handleSuperellipseAreaDrag(x, y, moveEvent);
                        break;
                    case 'radius-grid':
                        this._handleRadiusGridDrag(index, x, y, moveEvent.ctrlKey);
                        break;
                }
            };

            const onMouseUp = () => {
                this.isDragging = false;
                // Al soltar el click, restaurar opacidad de las líneas de superelipse (si es el modo)
                if (dragType === 'superellipse-area') {
                    const hLine = document.getElementById('se-h-line');
                    const vLine = document.getElementById('se-v-line');
                    if (hLine) hLine.style.opacity = 1;
                    if (vLine) vLine.style.opacity = 1;
                }
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp, { once: true });
            onMouseMove(e); 
        }

        _handleRadiusGridDrag(cellIndex, xPercent, yPercent, isCtrlPressed) {
            const cornerMap = { 0: 0, 1: -1, 2: 1, 3: -1, 4: 4, 5: -1, 6: 3, 7: -1, 8: 2 };
            let cornerIndex = cornerMap[cellIndex];

            if (cornerIndex === 4 || isCtrlPressed) {
                const newRx = Math.round(xPercent);
                const newRy = Math.round(yPercent);
                const rX = [newRx, newRx, newRx, newRx];
                const rY = [newRy, newRy, newRy, newRy];
                this._dispatchEvent('previewInteraction', { type: 'radiusDrag', value: { rX, rY } });
                return;
            }

            if (cornerIndex !== -1) {
                let rX = [...this.state.rX];
                let rY = [...this.state.rY];
                let newRXValue = xPercent;
                let newRYValue = yPercent;

                if (cornerIndex === 1 || cornerIndex === 2) newRXValue = 100 - xPercent;
                if (cornerIndex === 2 || cornerIndex === 3) newRYValue = 100 - yPercent;
                
                rX[cornerIndex] = Math.round(newRXValue);
                rY[cornerIndex] = Math.round(newRYValue);
                this._dispatchEvent('previewInteraction', { type: 'radiusDrag', value: { rX, rY } });
            }
        }
        
        _handleSuperellipseAreaDrag(xPercent, yPercent, event) {
            const valueUpdate = {};
            const hLine = document.getElementById('se-h-line');
            const vLine = document.getElementById('se-v-line');
            
            if (event.ctrlKey) {
                // Ctrl (Curvatura - X-axis)
                valueUpdate.superellipseValue = parseFloat(((xPercent - 50) / 10).toFixed(2));
                // Ocultar línea Y (horizontal) y mostrar línea X (vertical)
                if (hLine) hLine.style.opacity = 0; 
                if (vLine) vLine.style.opacity = 1;
            } else if (event.shiftKey) {
                // Shift (Radio - Y-axis)
                valueUpdate.simpleBorderRadius = Math.round(yPercent * 1.5);
                // Ocultar línea X (vertical) y mostrar línea Y (horizontal)
                if (hLine) hLine.style.opacity = 1; 
                if (vLine) vLine.style.opacity = 0;
            } else {
                // Ambas
                valueUpdate.superellipseValue = parseFloat(((xPercent - 50) / 10).toFixed(2));
                valueUpdate.simpleBorderRadius = Math.round(yPercent * 1.5);
                // Mostrar ambas líneas
                if (hLine) hLine.style.opacity = 1; 
                if (vLine) vLine.style.opacity = 1;
            }

            // Mover las líneas visualmente (si existen)
            if (vLine) vLine.style.left = `${xPercent}%`;
            if (hLine) hLine.style.top = `${yPercent}%`;
            
            this._dispatchEvent('previewInteraction', { type: 'superellipseDrag', value: valueUpdate });
        }
        
        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail, bubbles: true, cancelable: true });
            this.dom.wrapper.dispatchEvent(event);
        }
    }

    window.ContourTools.ContourPreviewManager = ContourPreviewManager;
})();