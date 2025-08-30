function cleanHtml(htmlString) {
    if (!htmlString) return null;

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');
    const body = doc.body;

    const iterator = document.createNodeIterator(body, NodeFilter.SHOW_COMMENT, null);
    const commentsToRemove = [];
    let currentNode;
    while (currentNode = iterator.nextNode()) {
        commentsToRemove.push(currentNode);
    }
    commentsToRemove.forEach(comment => comment.parentNode.removeChild(comment));

    const allElements = body.querySelectorAll('*');
    const preservedAttributes = ['href', 'src'];
    allElements.forEach(el => {
        for (let i = el.attributes.length - 1; i >= 0; i--) {
            const attrName = el.attributes[i].name;
            if (!preservedAttributes.includes(attrName.toLowerCase())) {
                el.removeAttribute(attrName);
            }
        }
    });

    body.querySelectorAll('b').forEach(tag => {
        const parent = tag.parentNode;
        while (tag.firstChild) { parent.insertBefore(tag.firstChild, tag); }
        parent.removeChild(tag);
    });

    return body.innerHTML;
}


function insertContent(contentToInsert, isHtml) {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    selection.deleteFromDocument();
    const range = selection.getRangeAt(0);
    if (isHtml && contentToInsert) {
        range.insertNode(range.createContextualFragment(contentToInsert));
    } else if (contentToInsert) {
        range.insertNode(document.createTextNode(contentToInsert));
    }
    selection.collapseToEnd();
}


function activateCopyCleaner() {
    document.addEventListener('copy', () => {
        setTimeout(async () => {
            try {
                const items = await navigator.clipboard.read();
                for (const item of items) {
                    if (item.types.includes('text/html')) {
                        const dirtyHtml = await (await item.getType('text/html')).text();
                        const cleanedHtml = cleanHtml(dirtyHtml);
                        if (cleanedHtml && cleanedHtml !== dirtyHtml) {
                            const tempDiv = document.createElement('div');
                            tempDiv.innerHTML = cleanedHtml;
                            const plainText = tempDiv.textContent || '';
                            await navigator.clipboard.write([new ClipboardItem({
                                'text/html': new Blob([cleanedHtml], { type: 'text/html' }),
                                'text/plain': new Blob([plainText], { type: 'text/plain' })
                            })]);
                        }
                        break;
                    }
                }
            } catch (err) {
                if (err.name !== 'NotAllowedError') console.error('Clean-on-Copy failed:', err);
            }
        }, 150);
    }, true);
}


function activatePasteCleaner() {
    async function handlePaste(clipboardData) {
        let dirtyHtml = '', plainText = '';
        if (clipboardData) {
            if (clipboardData.types.includes('text/html')) dirtyHtml = clipboardData.getData('text/html');
            else if (clipboardData.types.includes('text/plain')) plainText = clipboardData.getData('text/plain');
        } else {
            try {
                const items = await navigator.clipboard.read();
                for (const item of items) {
                    if (item.types.includes('text/html')) { dirtyHtml = await (await item.getType('text/html')).text(); break; }
                    if (item.types.includes('text/plain')) { plainText = await (await item.getType('text/plain')).text(); }
                }
            } catch (err) { if (err.name !== 'NotAllowedError') console.error('Clean-on-Paste failed:', err); return; }
        }
        if (dirtyHtml) insertContent(cleanHtml(dirtyHtml), true);
        else if (plainText) insertContent(plainText, false);
    }

    function isRichEditorTarget(element) {
        if (!element) return false;
        const isContentEditable = element.isContentEditable;
        const isStandardInput = ['INPUT', 'TEXTAREA'].includes(element.tagName.toUpperCase());
        const ownerDoc = element.ownerDocument;
        const isDesignMode = ownerDoc && ownerDoc.designMode === 'on';
        return (isContentEditable && !isStandardInput) || isDesignMode;
    }

    document.addEventListener('paste', e => {
        if (isRichEditorTarget(e.target)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            handlePaste(e.clipboardData);
        }
    }, true);

    document.addEventListener('keydown', e => {
        const isCtrlOrCmd = e.ctrlKey || e.metaKey;
        if (isCtrlOrCmd && e.key.toLowerCase() === 'v' && isRichEditorTarget(e.target)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            handlePaste(null);
        }
    }, true);
}


(function main() {
    const currentHostname = window.location.hostname;

    chrome.storage.sync.get(['copy_domains', 'paste_domains'], (result) => {
        const copyDomains = result.copy_domains || [];
        const pasteDomains = result.paste_domains || [];

        if (copyDomains.includes(currentHostname)) {
            activateCopyCleaner();
        }

        if (pasteDomains.includes(currentHostname)) {
            activatePasteCleaner();
        }
    });
})();