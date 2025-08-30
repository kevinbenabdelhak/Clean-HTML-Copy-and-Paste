document.addEventListener('DOMContentLoaded', () => {


    function setupListManagement(type) {
        const listElement = document.getElementById(`${type}-list`);
        const formElement = document.getElementById(`${type}-form`);
        const inputElement = document.getElementById(`${type}-domain`);
        const storageKey = `${type}_domains`;

        let domains = [];

        function loadDomains() {
            chrome.storage.sync.get({ [storageKey]: [] }, (result) => {
                domains = result[storageKey];
                renderDomains();
            });
        }

        function renderDomains() {
            listElement.innerHTML = '';
            domains.forEach((domain, index) => {
                const li = document.createElement('li');

                const domainSpan = document.createElement('span');
                domainSpan.className = 'domain-name';
                domainSpan.textContent = domain;
                domainSpan.title = domain;
                li.appendChild(domainSpan);

                const removeBtn = document.createElement('span');
                removeBtn.textContent = 'X';
                removeBtn.className = 'remove-btn';
                removeBtn.title = 'Supprimer';
                removeBtn.addEventListener('click', () => removeDomain(index));
                li.appendChild(removeBtn);
                listElement.appendChild(li);
            });
        }

        function removeDomain(index) {
            domains.splice(index, 1);
            chrome.storage.sync.set({ [storageKey]: domains }, renderDomains);
        }

        formElement.addEventListener('submit', (e) => {
            e.preventDefault();
            const newDomain = inputElement.value.trim();
            if (newDomain && !domains.includes(newDomain)) {
                domains.push(newDomain);
                chrome.storage.sync.set({ [storageKey]: domains }, () => {
                    renderDomains();
                    inputElement.value = '';
                });
            }
        });

        loadDomains();
    }


    setupListManagement('copy');
    setupListManagement('paste');
});
