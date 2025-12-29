window.serializeDom = function (element) {
    if (!element) return null;

    // Helper to get computed styles
    const getStyles = (el) => {
        const computed = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        return {
            // Layout
            display: computed.display,
            position: computed.position,
            flexDirection: computed.flexDirection,
            justifyContent: computed.justifyContent,
            alignItems: computed.alignItems,
            flexWrap: computed.flexWrap,
            gap: computed.gap,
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
    };

    const style = getStyles(element);

    // Skip hidden elements or scripts/styles
    if (style.display === 'none' || style.opacity === 0 || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME'].includes(element.tagName)) {
        return null;
    }

    // Handle SVG
    if (element.tagName === 'SVG') {
        return {
            type: 'svg',
            name: element.className instanceof SVGAnimatedString ? 'SVG' : (element.className || 'SVG'),
            svg: element.outerHTML,
            style: style,
            children: []
        };
    }

    // Handle Image Tags specifically
    let imageSrc = null;
    if (element.tagName === 'IMG') {
        imageSrc = element.src;
    }

    // Handle Text Nodes
    let text = '';
    const children = [];

    // Capture Pseudo-elements (::before)
    const beforeStyle = window.getComputedStyle(element, '::before');
    if (beforeStyle.content && beforeStyle.content !== 'none' && beforeStyle.content !== '""') {
        const content = beforeStyle.content.replace(/['"]/g, '');
        if (content) {
            children.push({
                type: 'text',
                name: '::before',
                text: content,
                style: { ...getStyles(element), ...{ color: beforeStyle.color, fontSize: parseFloat(beforeStyle.fontSize) || 16 } }
            });
        }
    }

    element.childNodes.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim().length > 0) {
            text += child.textContent.trim() + ' ';
        } else if (child.nodeType === Node.ELEMENT_NODE) {
            const childJson = window.serializeDom(child);
            if (childJson) children.push(childJson);
        }
    });

    // Capture Pseudo-elements (::after)
    const afterStyle = window.getComputedStyle(element, '::after');
    if (afterStyle.content && afterStyle.content !== 'none' && afterStyle.content !== '""') {
        const content = afterStyle.content.replace(/['"]/g, '');
        if (content) {
            children.push({
                type: 'text',
                name: '::after',
                text: content,
                style: { ...getStyles(element), ...{ color: afterStyle.color, fontSize: parseFloat(afterStyle.fontSize) || 16 } }
            });
        }
    }

    // Derived Name Logic
    let derivedName = element.tagName.toLowerCase();
    if (element.id) derivedName = `#${element.id}`;
    else if (element.getAttribute('aria-label')) derivedName = element.getAttribute('aria-label');
    else if (element.className && typeof element.className === 'string') {
        const classes = element.className.split(/\s+/).filter(c => c && !c.includes(':'));
        if (classes.length > 0) derivedName = classes[0];
    }

    return {
        type: element.tagName.toLowerCase(),
        name: derivedName,
        id: element.id,
        ariaLabel: element.getAttribute('aria-label'),
        text: text.trim(),
        imageSrc: imageSrc,
        style: style,
        children: children
    };
};
