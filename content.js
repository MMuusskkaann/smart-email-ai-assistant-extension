console.log("Email Writer");

// ✅ Get email content from compose/reply window
function getEmailcontent() {
    const selectors = [
        '.h7',
        '.a3s.aiL',
        '.gmail_quote',
        '[role="presentation"]'
    ];

    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content) {
            return content.innerText.trim();
        }
    }

    return ''; // move outside loop
}

// ✅ Find Gmail compose toolbar
function findcomposetoolbar() {
    const selectors = ['.aDh', '.btC', '[role="toolbar"]', '.gU.Up'];

    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar) {
            return toolbar;
        }
    }

    return null;
}

// ✅ Create AI Reply Button (aligned left of Send button)
function createATButton() {
    const button = document.createElement('span'); // span for inline alignment
    button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3 ai-reply-button';
    button.style.marginRight = '4px'; // small space before Send
    button.style.verticalAlign = 'middle';
    button.innerText = 'AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    button.style.userSelect = 'none';
    button.style.cursor = 'pointer';

    return button;
}

// ✅ Inject Button into toolbar, before Send button
function injectButton() {
    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove();

    const toolbar = findcomposetoolbar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar found");
    const button = createATButton();

    // Find Send button and insert AI Reply before it
    const sendButton = toolbar.querySelector('div[role="button"][aria-label^="Send"]');
    if (sendButton) {
        sendButton.parentNode.insertBefore(button, sendButton);
    } else {
        toolbar.appendChild(button); // fallback
    }

    button.addEventListener('click', async () => {
        try {
            button.innerText = 'Generating...';
            button.disabled = true;

            const emailContent = getEmailcontent();

            // ⚠️ Content script fetch may have CORS issue
            const response = await fetch('http://localhost:8080/api/email/generator', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    emailContent: emailContent,
                    tone: 'Professional',
                }),
            });

            if (!response.ok) throw new Error("API Request Failed");

            const generatedReply = await response.text();

            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');
            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            }

        } catch (error) {
            console.error("AI Reply Error:", error);
        } finally {
            button.innerText = 'AI Reply';
            button.disabled = false;
        }
    });
}

// ✅ MutationObserver to watch for new compose windows
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);

        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (
                node.matches('.aDh, .btC, [role="dialog"]') ||
                node.querySelector('.aDh, .btC, [role="dialog"]')
            )
        );

        if (hasComposeElements) {
            console.log("Compose Window Detected.");
            setTimeout(injectButton, 1000); // wait for Gmail DOM to stabilize
        }
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});