import * as React from 'react';
import * as ReactDOM from 'react-dom/client';
import './ui.css';

function App() {
    const [url, setUrl] = React.useState('https://example.com');
    const [activeTab, setActiveTab] = React.useState('Web');
    const [useAutoLayout, setUseAutoLayout] = React.useState(true);
    const [isLoading, setIsLoading] = React.useState(false);

    // File Tab State
    const [htmlInput, setHtmlInput] = React.useState('<div class="card">\n  <h1>Hello World</h1>\n  <p>This is a sample.</p>\n  <button>Click Me</button>\n</div>');
    const [cssInput, setCssInput] = React.useState('.card {\n  display: flex;\n  flex-direction: column;\n  padding: 20px;\n  gap: 10px;\n  background-color: #f0f0f0;\n  border-radius: 8px;\n}\nbutton {\n  padding: 8px 16px;\n  background-color: #007AFF;\n  color: white;\n  border: none;\n  border-radius: 4px;\n}');

    // Export Tab State
    const [generatedCode, setGeneratedCode] = React.useState('');

    React.useEffect(() => {
        window.onmessage = (event) => {
            const { type, code } = event.data.pluginMessage;
            if (type === 'code-generated') {
                setGeneratedCode(code);
            }
        };
    }, []);

    const handleImport = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('http://localhost:3000/api/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            if (!response.ok) throw new Error('Failed to fetch');

            const data = await response.json();
            parent.postMessage({ pluginMessage: { type: 'import-html', data, useAutoLayout } }, '*');
        } catch (error) {
            console.error(error);
            alert('Failed to import. Make sure the backend server is running on port 3000.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleHtmlImport = () => {
        // 1. Create a hidden container to render the HTML
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.top = '-9999px';
        container.innerHTML = `<style>${cssInput}</style>${htmlInput}`;
        document.body.appendChild(container);

        // 2. Parse the DOM to JSON
        const json = parseDomToJson(container.firstElementChild as HTMLElement);

        // 3. Clean up
        document.body.removeChild(container);

        // 4. Send to Figma
        parent.postMessage({ pluginMessage: { type: 'import-html', data: json, useAutoLayout } }, '*');
    };

    const handleGenerateCode = () => {
        parent.postMessage({ pluginMessage: { type: 'generate-code' } }, '*');
    };

    return (
        <div className="container">
            <div className="tabs">
                {['Web', 'File', 'Export', 'Extension'].map(tab => (
                    <div
                        key={tab}
                        className={`tab ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </div>
                ))}
            </div>

            {activeTab === 'Web' && (
                <div className="input-group">
                    <label className="label">Import via URL</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                            type="text"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://website.com"
                        />
                        <button className="primary" style={{ width: 'auto' }} onClick={handleImport} disabled={isLoading}>
                            {isLoading ? 'Loading...' : 'Import'}
                        </button>
                    </div>
                    <div style={{ marginTop: '20px', fontSize: '11px', color: '#888', textAlign: 'center' }}>
                        Note: Ensure the backend server is running at http://localhost:3000
                    </div>

                    {/* Debug Section */}
                    <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
                        <div className="label" style={{ marginBottom: '8px' }}>Debug</div>
                        <button className="secondary" onClick={() => {
                            const json = JSON.stringify({ url, useAutoLayout }, null, 2);
                            const blob = new Blob([json], { type: 'application/json' });
                            const href = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = href;
                            link.download = 'debug_request.json';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }}>
                            Download Request JSON
                        </button>
                    </div>
                </div>
            )}

            {activeTab === 'File' && (
                <div className="input-group">
                    <label className="label">HTML</label>
                    <textarea
                        rows={6}
                        value={htmlInput}
                        onChange={(e) => setHtmlInput(e.target.value)}
                        placeholder="<div>...</div>"
                    />
                    <label className="label">CSS (Optional)</label>
                    <textarea
                        rows={6}
                        value={cssInput}
                        onChange={(e) => setCssInput(e.target.value)}
                        placeholder=".class { ... }"
                    />
                    <button className="primary" onClick={handleHtmlImport}>Convert to Figma</button>
                </div>
            )}

            {activeTab === 'Export' && (
                <div className="input-group">
                    <div style={{ marginBottom: '12px' }}>
                        Select a frame in Figma and click below to generate HTML/CSS.
                    </div>
                    <button className="primary" onClick={handleGenerateCode} style={{ marginBottom: '16px' }}>Generate Code</button>

                    {generatedCode && (
                        <>
                            <label className="label">Generated Code</label>
                            <div className="code-viewer">
                                {generatedCode}
                            </div>
                        </>
                    )}
                </div>
            )}

            {activeTab === 'Extension' && (
                <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                    Download our Chrome Extension to capture full pages.
                </div>
            )}

            <div className="options">
                <div className="label" style={{ marginBottom: '12px' }}>Options</div>

                <div className="toggle-row">
                    <span className="toggle-label">Use Autolayout</span>
                    <input
                        type="checkbox"
                        checked={useAutoLayout}
                        onChange={(e) => setUseAutoLayout(e.target.checked)}
                    />
                </div>
            </div>
        </div>
    );
}

// Helper to parse DOM to JSON (High Fidelity)
function parseDomToJson(element: HTMLElement): any {
    if (!element) return null;

    const computed = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    const style: any = {
        // Layout
        display: computed.display,
        position: computed.position,
        flexDirection: computed.flexDirection,
        justifyContent: computed.justifyContent,
        alignItems: computed.alignItems,
        flexWrap: computed.flexWrap,
        gap: parseFloat(computed.gap) || 0,
        flexGrow: parseFloat(computed.flexGrow) || 0,
        flexShrink: parseFloat(computed.flexShrink) || 0,
        alignSelf: computed.alignSelf,
        flexBasis: computed.flexBasis,
        maxWidth: computed.maxWidth,
        maxHeight: computed.maxHeight,
        minWidth: computed.minWidth,
        minHeight: computed.minHeight,
        rawWidth: computed.width,
        rawHeight: computed.height,

        // Box Model
        width: rect.width,
        height: rect.height,
        x: rect.x,
        y: rect.y,
        paddingTop: parseFloat(computed.paddingTop) || 0,
        paddingRight: parseFloat(computed.paddingRight) || 0,
        paddingBottom: parseFloat(computed.paddingBottom) || 0,
        paddingLeft: parseFloat(computed.paddingLeft) || 0,
        marginTop: parseFloat(computed.marginTop) || 0,
        marginRight: parseFloat(computed.marginRight) || 0,
        marginBottom: parseFloat(computed.marginBottom) || 0,
        marginLeft: parseFloat(computed.marginLeft) || 0,
        boxSizing: computed.boxSizing,

        // Visuals
        backgroundColor: computed.backgroundColor,
        backgroundImage: computed.backgroundImage !== 'none' ? computed.backgroundImage : null,
        color: computed.color,
        opacity: parseFloat(computed.opacity) || 1,
        borderRadius: parseFloat(computed.borderRadius) || 0,

        // Borders
        borderWidth: parseFloat(computed.borderWidth) || 0,
        borderColor: computed.borderColor,
        borderStyle: computed.borderStyle,

        // Shadows
        boxShadow: computed.boxShadow !== 'none' ? computed.boxShadow : null,

        // Typography
        fontSize: parseFloat(computed.fontSize) || 16,
        fontWeight: computed.fontWeight,
        lineHeight: computed.lineHeight,
        letterSpacing: computed.letterSpacing,
        textAlign: computed.textAlign,
        textTransform: computed.textTransform,
        textDecoration: computed.textDecorationLine,
        fontFamily: computed.fontFamily,

        // Misc
        zIndex: computed.zIndex === 'auto' ? 0 : parseInt(computed.zIndex),
        overflow: computed.overflow,
    };

    // Skip hidden
    if (style.display === 'none' || style.opacity === 0 || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME'].includes(element.tagName)) return null;

    // Handle SVG
    if (element.tagName === 'SVG') {
        const className = (element as any).className;
        return {
            type: 'svg',
            name: (className instanceof SVGAnimatedString) ? 'SVG' : (className || 'SVG'),
            svg: element.outerHTML,
            style: style,
            children: []
        };
    }

    // Handle Image Tags specifically
    let imageSrc = null;
    if (element.tagName === 'IMG') {
        imageSrc = (element as HTMLImageElement).src;
    }

    // Handle Text Nodes
    let text = '';
    const children: any[] = [];

    // Capture Pseudo-elements (::before)
    const beforeStyle = window.getComputedStyle(element, '::before');
    if (beforeStyle.content && beforeStyle.content !== 'none' && beforeStyle.content !== '""') {
        const content = beforeStyle.content.replace(/['"]/g, '');
        if (content) {
            children.push({
                type: 'text',
                name: '::before',
                text: content,
                style: { ...style, color: beforeStyle.color, fontSize: parseFloat(beforeStyle.fontSize) || 16 }
            });
        }
    }

    if (element.childNodes.length > 0) {
        element.childNodes.forEach(child => {
            if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) {
                text += child.textContent.trim() + ' ';
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                const childJson = parseDomToJson(child as HTMLElement);
                if (childJson) children.push(childJson);
            }
        });
    }

    // Capture Pseudo-elements (::after)
    const afterStyle = window.getComputedStyle(element, '::after');
    if (afterStyle.content && afterStyle.content !== 'none' && afterStyle.content !== '""') {
        const content = afterStyle.content.replace(/['"]/g, '');
        if (content) {
            children.push({
                type: 'text',
                name: '::after',
                text: content,
                style: { ...style, color: afterStyle.color, fontSize: parseFloat(afterStyle.fontSize) || 16 }
            });
        }
    }

    // Derived Name Logic
    let derivedName = element.tagName.toLowerCase();
    const ariaLabel = element.getAttribute('aria-label');
    if (element.id) derivedName = `#${element.id}`;
    else if (ariaLabel) derivedName = ariaLabel;
    else if (element.className && typeof element.className === 'string') {
        const classes = element.className.split(/\s+/).filter(c => c && !c.includes(':'));
        if (classes.length > 0) derivedName = classes[0];
    }

    return {
        type: element.tagName.toLowerCase(),
        name: derivedName,
        id: element.id || '',
        ariaLabel: element.getAttribute('aria-label') || '',
        text: text.trim(),
        imageSrc: imageSrc,
        style: style,
        children: children
    };
}

const root = ReactDOM.createRoot(document.getElementById('react-page') as HTMLElement);
root.render(<App />);
