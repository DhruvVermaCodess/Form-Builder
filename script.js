// Form Builder Application
class FormBuilder {
    constructor() {
        this.fields = [];
        this.fieldIdCounter = 0;
        this.currentEditingField = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDragAndDrop();
    }

    setupEventListeners() {
        // Navigation buttons
        document.getElementById('previewBtn').addEventListener('click', () => this.openPreviewPage());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveForm());
        document.getElementById('exportBtn').addEventListener('click', () => this.showExport());
        const publishBtn = document.getElementById('publishBtn');
        if (publishBtn) {
            publishBtn.addEventListener('click', () => this.showPublish());
        }

        // Modal close buttons
        document.getElementById('closePreview').addEventListener('click', () => this.hideModal('previewModal'));
        document.getElementById('closeExport').addEventListener('click', () => this.hideModal('exportModal'));
        document.getElementById('closeEdit').addEventListener('click', () => this.hideModal('editModal'));
        const closePublish = document.getElementById('closePublish');
        if (closePublish) {
            closePublish.addEventListener('click', () => this.hideModal('publishModal'));
        }

        // Export buttons
        document.getElementById('copyHtmlBtn').addEventListener('click', () => this.copyHtml());
        document.getElementById('downloadHtmlBtn').addEventListener('click', () => this.downloadHtml());
        const copyPublishLink = document.getElementById('copyPublishLink');
        if (copyPublishLink) {
            copyPublishLink.addEventListener('click', () => this.copyPublishLink());
        }

        // Edit form
        document.getElementById('editForm').addEventListener('submit', (e) => this.saveFieldEdit(e));
        document.getElementById('cancelEdit').addEventListener('click', () => this.hideModal('editModal'));

        // Close modals when clicking outside
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });
    }

    setupDragAndDrop() {
        const fieldOptions = document.querySelectorAll('.field-option');
        const canvas = document.getElementById('formCanvas');
        const placeholder = document.getElementById('canvasPlaceholder');

        // Make field options draggable
        fieldOptions.forEach(option => {
            option.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', option.dataset.fieldType);
                option.classList.add('dragging');
            });

            option.addEventListener('dragend', () => {
                option.classList.remove('dragging');
            });
        });

        // Canvas drop zone for adding new fields
        canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (e.dataTransfer.types.includes('text/plain')) {
                placeholder.classList.add('drag-over');
            }
        });

        canvas.addEventListener('dragleave', () => {
            placeholder.classList.remove('drag-over');
        });

        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            placeholder.classList.remove('drag-over');
            const fromReorder = e.dataTransfer.getData('application/x-reorder-id');
            if (fromReorder) {
                return; // handled by field-level drop zones
            }
            const fieldType = e.dataTransfer.getData('text/plain');
            if (fieldType) this.addField(fieldType);
        });

        // Enable reordering for existing and future fields
        this.enableReorderOnCanvas();
    }

    addField(type) {
        const fieldId = `field_${this.fieldIdCounter++}`;
        const field = {
            id: fieldId,
            type: type,
            label: this.getDefaultLabel(type),
            placeholder: this.getDefaultPlaceholder(type),
            required: false,
            options: this.getDefaultOptions(type)
        };

        this.fields.push(field);
        this.renderField(field);
        this.hidePlaceholder();
    }

    getDefaultLabel(type) {
        const labels = {
            text: 'Text Input',
            email: 'Email Address',
            phone: 'Phone Number',
            dropdown: 'Select Option',
            radio: 'Choose One',
            checkbox: 'Select All That Apply',
            date: 'Select Date',
            file: 'Upload File',
            submit: 'Submit'
        };
        return labels[type] || 'Field';
    }

    getDefaultPlaceholder(type) {
        const placeholders = {
            text: 'Enter text here...',
            email: 'Enter your email...',
            phone: 'Enter your phone number...',
            date: 'Select a date...',
            file: 'Choose file...'
        };
        return placeholders[type] || '';
    }

    getDefaultOptions(type) {
        if (type === 'dropdown' || type === 'radio' || type === 'checkbox') {
            return ['Option 1', 'Option 2', 'Option 3'];
        }
        return [];
    }

    renderField(field) {
        const canvas = document.getElementById('formCanvas');
        const fieldElement = this.createFieldElement(field);
        canvas.appendChild(fieldElement);
        this.enableReorderForFieldElement(fieldElement);
    }

    createFieldElement(field) {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'form-field';
        fieldDiv.dataset.fieldId = field.id;
        fieldDiv.innerHTML = this.getFieldHTML(field);
        
        // Add event listeners for field interactions
        fieldDiv.addEventListener('click', (e) => {
            if (!e.target.closest('.field-control-btn')) {
                this.selectField(field.id);
            }
        });

        // Add control buttons
        const controls = document.createElement('div');
        controls.className = 'field-controls';
        controls.innerHTML = `
            <button class="field-control-btn edit" onclick="formBuilder.editField('${field.id}')">✏️</button>
            <button class="field-control-btn delete" onclick="formBuilder.deleteField('${field.id}')">🗑️</button>
        `;
        fieldDiv.appendChild(controls);

        // Add drag handle
        const handle = document.createElement('div');
        handle.className = 'field-drag-handle';
        handle.textContent = '≡';
        fieldDiv.appendChild(handle);

        return fieldDiv;
    }

    getFieldHTML(field) {
        const requiredClass = field.required ? 'required' : '';
        let inputHTML = '';

        switch (field.type) {
            case 'text':
            case 'email':
            case 'phone':
            case 'date':
                inputHTML = `<input type="${field.type}" class="field-input" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}>`;
                break;
            case 'file':
                inputHTML = `<input type="file" class="field-input" ${field.required ? 'required' : ''}>`;
                break;
            case 'dropdown':
                inputHTML = `<select class="field-input" ${field.required ? 'required' : ''}>
                    <option value="">${field.placeholder || 'Select an option...'}</option>
                    ${field.options.map(option => `<option value="${option}">${option}</option>`).join('')}
                </select>`;
                break;
            case 'radio':
                inputHTML = `<div class="field-options-list">
                    ${field.options.map((option, index) => `
                        <div class="field-option-item">
                            <input type="radio" id="${field.id}_${index}" name="${field.id}" value="${option}" ${field.required ? 'required' : ''}>
                            <label for="${field.id}_${index}">${option}</label>
                        </div>
                    `).join('')}
                </div>`;
                break;
            case 'checkbox':
                inputHTML = `<div class="field-options-list">
                    ${field.options.map((option, index) => `
                        <div class="field-option-item">
                            <input type="checkbox" id="${field.id}_${index}" name="${field.id}" value="${option}">
                            <label for="${field.id}_${index}">${option}</label>
                        </div>
                    `).join('')}
                </div>`;
                break;
            case 'submit':
                inputHTML = `<button type="submit" class="btn btn-primary">${field.label}</button>`;
                break;
        }

        return `
            <label class="field-label ${requiredClass}">${field.label}</label>
            ${inputHTML}
        `;
    }

    selectField(fieldId) {
        // Remove previous selection
        document.querySelectorAll('.form-field').forEach(field => {
            field.classList.remove('selected');
        });

        // Select current field
        const fieldElement = document.querySelector(`[data-field-id="${fieldId}"]`);
        if (fieldElement) {
            fieldElement.classList.add('selected');
        }
    }

    editField(fieldId) {
        const field = this.fields.find(f => f.id === fieldId);
        if (!field) return;

        this.currentEditingField = field;
        
        // Populate edit form
        document.getElementById('fieldLabel').value = field.label;
        document.getElementById('fieldPlaceholder').value = field.placeholder || '';
        document.getElementById('fieldRequired').checked = field.required;
        
        // Show/hide options field based on field type
        const optionsGroup = document.getElementById('optionsGroup');
        const optionsTextarea = document.getElementById('fieldOptions');
        
        if (['dropdown', 'radio', 'checkbox'].includes(field.type)) {
            optionsGroup.style.display = 'block';
            optionsTextarea.value = field.options.join('\n');
        } else {
            optionsGroup.style.display = 'none';
            optionsTextarea.value = '';
        }

        this.showModal('editModal');
    }

    saveFieldEdit(e) {
        e.preventDefault();
        
        if (!this.currentEditingField) return;

        const formData = new FormData(e.target);
        const field = this.currentEditingField;

        // Update field properties
        field.label = formData.get('label');
        field.placeholder = formData.get('placeholder') || '';
        field.required = formData.has('required');

        // Update options for fields that support them
        if (['dropdown', 'radio', 'checkbox'].includes(field.type)) {
            const optionsText = formData.get('options') || '';
            field.options = optionsText.split('\n').filter(opt => opt.trim()).map(opt => opt.trim());
        }

        // Re-render the field
        this.rerenderField(field.id);
        this.hideModal('editModal');
        this.currentEditingField = null;
    }

    rerenderField(fieldId) {
        const fieldElement = document.querySelector(`[data-field-id="${fieldId}"]`);
        if (fieldElement) {
            const field = this.fields.find(f => f.id === fieldId);
            fieldElement.innerHTML = this.getFieldHTML(field);
            
            // Re-add control buttons
            const controls = document.createElement('div');
            controls.className = 'field-controls';
            controls.innerHTML = `
                <button class="field-control-btn edit" onclick="formBuilder.editField('${fieldId}')">✏️</button>
                <button class="field-control-btn delete" onclick="formBuilder.deleteField('${fieldId}')">🗑️</button>
            `;
            fieldElement.appendChild(controls);

            // Re-add drag handle and reorder listeners
            const handle = document.createElement('div');
            handle.className = 'field-drag-handle';
            handle.textContent = '≡';
            fieldElement.appendChild(handle);
            this.enableReorderForFieldElement(fieldElement);
        }
    }

    enableReorderOnCanvas() {
        const canvas = document.getElementById('formCanvas');
        canvas.addEventListener('dragover', (e) => {
            if (e.dataTransfer.types.includes('application/x-reorder-id')) {
                e.preventDefault();
                const afterElement = this.getDragAfterElement(canvas, e.clientY);
                const placeholder = this.getOrCreateReorderPlaceholder();
                if (afterElement == null) {
                    canvas.appendChild(placeholder);
                } else {
                    canvas.insertBefore(placeholder, afterElement);
                }
            }
        });
        canvas.addEventListener('drop', (e) => {
            const draggedId = e.dataTransfer.getData('application/x-reorder-id');
            if (!draggedId) return;
            e.preventDefault();
            const placeholder = document.querySelector('.form-field.reorder-placeholder');
            const afterId = placeholder && placeholder.nextElementSibling ? placeholder.nextElementSibling.dataset.fieldId : null;
            this.moveFieldBefore(draggedId, afterId);
            if (placeholder) placeholder.remove();
        });
        canvas.addEventListener('dragleave', (e) => {
            const placeholder = document.querySelector('.form-field.reorder-placeholder');
            if (placeholder && !canvas.contains(e.relatedTarget)) {
                placeholder.remove();
            }
        });
    }

    enableReorderForFieldElement(fieldElement) {
        const handle = fieldElement.querySelector('.field-drag-handle');
        if (!handle) return;
        fieldElement.setAttribute('draggable', 'true');
        handle.addEventListener('mousedown', () => {
            fieldElement.classList.add('dragging');
        });
        fieldElement.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('application/x-reorder-id', fieldElement.dataset.fieldId);
            e.dataTransfer.effectAllowed = 'move';
        });
        fieldElement.addEventListener('dragend', () => {
            fieldElement.classList.remove('dragging');
            const placeholder = document.querySelector('.form-field.reorder-placeholder');
            if (placeholder) placeholder.remove();
        });
    }

    getOrCreateReorderPlaceholder() {
        let placeholder = document.querySelector('.form-field.reorder-placeholder');
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.className = 'form-field reorder-placeholder';
            placeholder.style.height = '56px';
        }
        return placeholder;
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.form-field:not(.reorder-placeholder):not(.dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    moveFieldBefore(draggedId, beforeId) {
        if (draggedId === beforeId) return;
        const fromIndex = this.fields.findIndex(f => f.id === draggedId);
        if (fromIndex === -1) return;
        const [moved] = this.fields.splice(fromIndex, 1);
        let toIndex = this.fields.length;
        if (beforeId) {
            const idx = this.fields.findIndex(f => f.id === beforeId);
            toIndex = idx === -1 ? this.fields.length : idx;
        }
        this.fields.splice(toIndex, 0, moved);

        // Rebuild DOM order
        const canvas = document.getElementById('formCanvas');
        canvas.innerHTML = '';
        this.fields.forEach(field => {
            const el = this.createFieldElement(field);
            canvas.appendChild(el);
            this.enableReorderForFieldElement(el);
        });
    }

    deleteField(fieldId) {
        if (confirm('Are you sure you want to delete this field?')) {
            this.fields = this.fields.filter(f => f.id !== fieldId);
            const fieldElement = document.querySelector(`[data-field-id="${fieldId}"]`);
            if (fieldElement) {
                fieldElement.remove();
            }
            
            // Show placeholder if no fields left
            if (this.fields.length === 0) {
                this.showPlaceholder();
            }
        }
    }

    showPlaceholder() {
        const placeholder = document.getElementById('canvasPlaceholder');
        placeholder.style.display = 'flex';
    }

    hidePlaceholder() {
        const placeholder = document.getElementById('canvasPlaceholder');
        placeholder.style.display = 'none';
    }

    showPreview() {
        const previewForm = document.getElementById('previewForm');
        previewForm.innerHTML = this.generateFormHTML(true);
        this.showModal('previewModal');
    }

    openPreviewPage() {
        // Ensure there is saved data before navigating
        const savedData = localStorage.getItem('formBuilder_data');
        if (!savedData) {
            if (this.fields.length === 0) {
                this.showNotification('Add at least one field to preview.', 'info');
                return;
            }
            // Save current state so preview can load it
            this.saveForm();
        }
        window.open('preview.html', '_blank');
    }

    saveForm() {
        // In a real application, this would save to a server
        const formData = {
            fields: this.fields,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('formBuilder_data', JSON.stringify(formData));
        
        // Show success message
        this.showNotification('Form saved successfully!', 'success');
    }

    showExport() {
        const exportCode = document.getElementById('exportCode');
        exportCode.value = this.generateFormHTML(false);
        this.showModal('exportModal');
    }

    showPublish() {
        if (this.fields.length === 0) {
            this.showNotification('Add at least one field before publishing.', 'info');
            return;
        }
        const linkInput = document.getElementById('publishLink');
        if (linkInput) {
            linkInput.value = this.generatePublishLink();
        }
        this.showModal('publishModal');
    }

    generateFormHTML(isPreview = false) {
        if (this.fields.length === 0) {
            return '<p>No fields added yet.</p>';
        }

        let html = '<form class="preview-form">\n';
        
        this.fields.forEach(field => {
            const requiredClass = field.required ? 'required' : '';
            let fieldHTML = '';

            switch (field.type) {
                case 'text':
                case 'email':
                case 'phone':
                case 'date':
                    fieldHTML = `  <div class="form-field">
    <label class="field-label ${requiredClass}">${field.label}</label>
    <input type="${field.type}" class="field-input" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}>
  </div>`;
                    break;
                case 'file':
                    fieldHTML = `  <div class="form-field">
    <label class="field-label ${requiredClass}">${field.label}</label>
    <input type="file" class="field-input" ${field.required ? 'required' : ''}>
  </div>`;
                    break;
                case 'dropdown':
                    fieldHTML = `  <div class="form-field">
    <label class="field-label ${requiredClass}">${field.label}</label>
    <select class="field-input" ${field.required ? 'required' : ''}>
      <option value="">${field.placeholder || 'Select an option...'}</option>
      ${field.options.map(option => `      <option value="${option}">${option}</option>`).join('\n')}
    </select>
  </div>`;
                    break;
                case 'radio':
                    fieldHTML = `  <div class="form-field">
    <label class="field-label ${requiredClass}">${field.label}</label>
    <div class="field-options-list">
      ${field.options.map((option, index) => `      <div class="field-option-item">
        <input type="radio" id="${field.id}_${index}" name="${field.id}" value="${option}" ${field.required ? 'required' : ''}>
        <label for="${field.id}_${index}">${option}</label>
      </div>`).join('\n')}
    </div>
  </div>`;
                    break;
                case 'checkbox':
                    fieldHTML = `  <div class="form-field">
    <label class="field-label ${requiredClass}">${field.label}</label>
    <div class="field-options-list">
      ${field.options.map((option, index) => `      <div class="field-option-item">
        <input type="checkbox" id="${field.id}_${index}" name="${field.id}" value="${option}">
        <label for="${field.id}_${index}">${option}</label>
      </div>`).join('\n')}
    </div>
  </div>`;
                    break;
                case 'submit':
                    fieldHTML = `  <div class="form-field">
    <button type="submit" class="btn btn-primary">${field.label}</button>
  </div>`;
                    break;
            }
            
            html += fieldHTML + '\n';
        });
        
        html += '</form>';
        return html;
    }

    generatePublishLink() {
        const baseUrl = `${location.origin}${location.pathname}`;
        const payload = { fields: this.fields };
        const json = JSON.stringify(payload);
        const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(json))));
        const url = `${baseUrl}?fill=1&form=${encoded}`;
        return url;
    }

    copyPublishLink() {
        const linkInput = document.getElementById('publishLink');
        if (!linkInput) return;
        linkInput.select();
        document.execCommand('copy');
        this.showNotification('Publish link copied to clipboard!', 'success');
    }

    copyHtml() {
        const exportCode = document.getElementById('exportCode');
        exportCode.select();
        document.execCommand('copy');
        this.showNotification('HTML code copied to clipboard!', 'success');
    }

    downloadHtml() {
        const exportCode = document.getElementById('exportCode');
        const blob = new Blob([exportCode.value], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'form.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showNotification('HTML file downloaded!', 'success');
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : '#3b82f6'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            z-index: 1001;
            animation: slideInRight 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Remove notification after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyles);

// Initialize the form builder when the page loads
let formBuilder;
document.addEventListener('DOMContentLoaded', () => {
    formBuilder = new FormBuilder();
    
    // Load saved data if available
    const savedData = localStorage.getItem('formBuilder_data');
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            if (data.fields && data.fields.length > 0) {
                formBuilder.fields = data.fields;
                formBuilder.fieldIdCounter = data.fields.length;
                
                // Render saved fields
                data.fields.forEach(field => {
                    formBuilder.renderField(field);
                });
                formBuilder.hidePlaceholder();
            }
        } catch (e) {
            console.error('Error loading saved data:', e);
        }
    }
    
    // Check for fill-only mode via URL
    try {
        const params = new URLSearchParams(window.location.search);
        const isFillMode = params.get('fill') === '1' && params.get('form');
        if (isFillMode) {
            document.body.classList.add('fill-mode');
            const encoded = params.get('form');
            const json = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
            const payload = JSON.parse(json);
            if (payload && Array.isArray(payload.fields)) {
                formBuilder.fields = payload.fields;
                renderFillMode();
            }
        }
    } catch (e) {
        console.error('Error initializing fill mode:', e);
    }
});

function renderFillMode() {
    // Hide builder-only UI
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.style.display = 'none';
    const navButtons = document.querySelector('.nav-buttons');
    if (navButtons) navButtons.style.display = 'none';
    const canvasHeader = document.querySelector('.canvas-header p');
    if (canvasHeader) canvasHeader.textContent = 'Fill out the form below';

    // Render the form
    const canvas = document.getElementById('formCanvas');
    if (!canvas) return;
    canvas.innerHTML = formBuilder.generateFormHTML(true);

    // Attach submit handler
    const formEl = canvas.querySelector('form.preview-form');
    if (formEl) {
        formEl.addEventListener('submit', (e) => {
            e.preventDefault();
            formBuilder.showNotification('Response submitted. Thank you!', 'success');
            try {
                const data = new FormData(formEl);
                // Here we could send to server; for now just clear or disable
                formEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = true);
            } catch {}
        });
    }
}
