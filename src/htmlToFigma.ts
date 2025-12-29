export async function createFigmaNodes(data: any, useAutoLayout: boolean, parentX: number = 0, parentY: number = 0, parentLayoutMode: string = 'NONE'): Promise<SceneNode> {
    const { type, name, style, children, text, imageSrc } = data;

    let node: SceneNode;

    // --- 1. Create Node Type ---
    if (type === 'text' || (text && (!children || !children.length) && !imageSrc)) {
        node = await createTextNode(data);
    } else if (type === 'img' || imageSrc) {
        node = await createImageNode(data);
    } else if (type === 'svg' && data.svg) {
        try {
            node = figma.createNodeFromSvg(data.svg);
            node.name = name || 'SVG';
        } catch (e) {
            node = figma.createFrame();
            node.name = name || 'Frame';
        }
    } else {
        node = figma.createFrame();
        node.name = getSemanticName(data);
    }

    // --- 2. Apply Common Styles ---
    const frame = node as FrameNode;

    // Size
    if (typeof style.width === 'number' && typeof style.height === 'number' && style.width > 0 && style.height > 0) {
        node.resize(style.width, style.height);
    }

    // Position
    if (parentLayoutMode === 'NONE' || style.position === 'absolute' || style.position === 'fixed') {
        const localX = style.x - parentX;
        const localY = style.y - parentY;
        node.x = localX;
        node.y = localY;
    }

    // Fills
    if ('fills' in node) {
        const fills: Paint[] = [];
        if (style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') {
            const { r, g, b, a } = parseColor(style.backgroundColor);
            fills.push({ type: 'SOLID', color: { r, g, b }, opacity: (style.opacity || 1) * a });
        }
        if (style.backgroundImage && style.backgroundImage !== 'none') {
            const match = style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
            if (match && match[1]) {
                try {
                    const image = await figma.createImageAsync(match[1]);
                    fills.push({ type: 'IMAGE', scaleMode: 'FILL', imageHash: image.hash });
                } catch (e) { }
            }
        }
        if (fills.length === 0 && node.type === 'FRAME') {
            node.fills = [];
        } else if (fills.length > 0) {
            node.fills = fills;
        }
    }

    // Overflow / Clipping
    if ('clipsContent' in node) {
        node.clipsContent = style.overflow === 'hidden';
    }

    // Borders, Radius, Shadows
    if ('strokes' in node && style.borderWidth > 0 && style.borderColor) {
        const { r, g, b, a } = parseColor(style.borderColor);
        node.strokes = [{ type: 'SOLID', color: { r, g, b }, opacity: a }];
        node.strokeWeight = style.borderWidth;
    }
    if ('cornerRadius' in node && style.borderRadius > 0) {
        node.cornerRadius = style.borderRadius;
    }
    if ('effects' in node && style.boxShadow && style.boxShadow !== 'none') {
        node.effects = [{
            type: 'DROP_SHADOW',
            color: { r: 0, g: 0, b: 0, a: 0.2 },
            offset: { x: 0, y: 4 },
            radius: 4,
            visible: true,
            blendMode: 'NORMAL'
        }];
    }

    // --- 3. Auto Layout (Broader Detection) ---
    if (node.type === 'FRAME' && useAutoLayout && children && children.length > 0) {
        const layoutMode = detectLayoutMode(style, children);
        frame.layoutMode = layoutMode === 'HORIZONTAL_REVERSE' || layoutMode === 'VERTICAL_REVERSE'
            ? (layoutMode === 'HORIZONTAL_REVERSE' ? 'HORIZONTAL' : 'VERTICAL')
            : layoutMode;

        const gap = parseFloat(style.gap);
        frame.itemSpacing = isNaN(gap) ? 0 : gap;

        frame.paddingLeft = style.paddingLeft || 0;
        frame.paddingRight = style.paddingRight || 0;
        frame.paddingTop = style.paddingTop || 0;
        frame.paddingBottom = style.paddingBottom || 0;

        // Alignment Mapping
        if (style.justifyContent === 'space-between' || style.justifyContent === 'space-around' || style.justifyContent === 'space-evenly') {
            frame.primaryAxisAlignItems = 'SPACE_BETWEEN';
        } else if (style.justifyContent === 'center') {
            frame.primaryAxisAlignItems = 'CENTER';
        } else if (style.justifyContent === 'flex-end' || style.justifyContent === 'end' || style.justifyContent === 'right') {
            frame.primaryAxisAlignItems = 'MAX';
        } else {
            frame.primaryAxisAlignItems = 'MIN';
        }

        if (style.alignItems === 'center') {
            frame.counterAxisAlignItems = 'CENTER';
        } else if (style.alignItems === 'flex-end' || style.alignItems === 'end' || style.alignItems === 'bottom') {
            frame.counterAxisAlignItems = 'MAX';
        } else {
            frame.counterAxisAlignItems = 'MIN';
        }

        // Sizing Heuristics
        const isWidthFixed = style.width > 0 && style.boxSizing !== 'content-box' && style.display !== 'inline' && !style.rawWidth?.includes('%');
        const isHeightFixed = style.height > 0 && style.display !== 'inline' && !style.rawHeight?.includes('%');

        frame.primaryAxisSizingMode = isWidthFixed ? 'FIXED' : 'AUTO';
        frame.counterAxisSizingMode = isHeightFixed ? 'FIXED' : 'AUTO';

        if (style.flexWrap === 'wrap') {
            frame.layoutWrap = 'WRAP';
        }
    }

    // --- 4. Recursion (Children) ---
    if ('appendChild' in node && children && children.length > 0) {
        let sortedChildren = [...children].sort((a, b) => (a.style.zIndex || 0) - (b.style.zIndex || 0));

        // Handle Reverse Layouts
        const isReverse = style.flexDirection?.includes('reverse');
        if (isReverse) {
            sortedChildren = sortedChildren.reverse();
        }

        for (const childData of sortedChildren) {
            // Optimization: Skip redundant wrapper frames (divs with no styles and one child)
            if (childData.children && childData.children.length === 1 &&
                childData.type === 'div' &&
                (!childData.style.backgroundColor || childData.style.backgroundColor === 'rgba(0, 0, 0, 0)' || childData.style.backgroundColor === 'transparent') &&
                (!childData.style.borderWidth || childData.style.borderWidth === 0) &&
                (!childData.style.boxShadow || childData.style.boxShadow === 'none') &&
                childData.style.paddingTop === 0 && childData.style.paddingRight === 0 &&
                childData.style.paddingBottom === 0 && childData.style.paddingLeft === 0 &&
                childData.style.position !== 'absolute' && childData.style.position !== 'fixed' &&
                childData.style.display !== 'flex' && childData.style.display !== 'grid') {

                // Transfer name/id/margins to the actual child
                const actualChildData = childData.children[0];
                if (childData.id) actualChildData.id = childData.id;
                if (childData.ariaLabel) actualChildData.ariaLabel = childData.ariaLabel;

                // Merge margins
                actualChildData.style.marginTop = (actualChildData.style.marginTop || 0) + (childData.style.marginTop || 0);
                actualChildData.style.marginRight = (actualChildData.style.marginRight || 0) + (childData.style.marginRight || 0);
                actualChildData.style.marginBottom = (actualChildData.style.marginBottom || 0) + (childData.style.marginBottom || 0);
                actualChildData.style.marginLeft = (actualChildData.style.marginLeft || 0) + (childData.style.marginLeft || 0);

                // Recursively call with the inner child
                let childNode = await createFigmaNodes(actualChildData, useAutoLayout, style.x, style.y, (node as any).layoutMode || 'NONE');
                node.appendChild(childNode);
                continue;
            }

            let childNode = await createFigmaNodes(childData, useAutoLayout, style.x, style.y, (node as any).layoutMode || 'NONE');

            // Handle Margins via Wrapper
            const hasMargin = childData.style.marginTop > 0 || childData.style.marginRight > 0 ||
                childData.style.marginBottom > 0 || childData.style.marginLeft > 0;

            if (hasMargin && useAutoLayout && (node as any).layoutMode !== 'NONE') {
                const wrapper = figma.createFrame();
                // Don't use utility classes in margin wrapper name
                const cleanChildName = childNode.name.replace(/^(max-w-|mx-|my-|p[xy]-|flex|grid|relative|absolute|fixed).*/, '').trim() || childNode.name;
                wrapper.name = `Margin: ${cleanChildName}`;
                wrapper.fills = [];
                wrapper.layoutMode = 'VERTICAL';
                wrapper.primaryAxisSizingMode = 'AUTO';
                wrapper.counterAxisSizingMode = 'AUTO';

                wrapper.paddingTop = childData.style.marginTop;
                wrapper.paddingRight = childData.style.marginRight;
                wrapper.paddingBottom = childData.style.marginBottom;
                wrapper.paddingLeft = childData.style.marginLeft;

                wrapper.appendChild(childNode);
                childNode = wrapper;
            }

            node.appendChild(childNode);

            if (node.type === 'FRAME' && (node as FrameNode).layoutMode !== 'NONE') {
                // Layout Grow (Fill Container in Primary Axis)
                if (childData.style.flexGrow > 0 || childData.style.rawWidth === '100%' || childData.style.flex === '1') {
                    if ('layoutGrow' in childNode) {
                        (childNode as any).layoutGrow = 1;
                    }
                }

                // Layout Align (Stretch in Counter Axis)
                const isStretch = style.alignItems === 'stretch' || childData.style.alignSelf === 'stretch' ||
                    childData.style.rawWidth === '100%' || childData.style.width === style.width;
                if (isStretch) {
                    if ('layoutAlign' in childNode) {
                        (childNode as any).layoutAlign = 'STRETCH';
                    }
                }

                // Absolute Positioning
                if (childData.style.position === 'absolute' || childData.style.position === 'fixed') {
                    if ('layoutPositioning' in childNode) {
                        childNode.layoutPositioning = 'ABSOLUTE';
                        childNode.x = childData.style.x - style.x;
                        childNode.y = childData.style.y - style.y;
                    }
                }
            }
        }
    }

    return node;
}

async function createTextNode(data: any): Promise<TextNode> {
    const { text, style, name } = data;
    const node = figma.createText();
    node.name = getSemanticName(data);

    const fontFamily = style.fontFamily ? style.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Inter';
    const fontWeight = style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 600 ? 'Bold' : 'Regular';

    try {
        await figma.loadFontAsync({ family: fontFamily, style: fontWeight });
        node.fontName = { family: fontFamily, style: fontWeight };
    } catch (e) {
        console.warn(`Failed to load font: ${fontFamily}, falling back to Inter`);
        await figma.loadFontAsync({ family: "Inter", style: fontWeight });
        node.fontName = { family: "Inter", style: fontWeight };
    }

    node.characters = text || ' ';
    node.fontSize = style.fontSize;

    // Text Wrapping in Auto Layout
    node.textAutoResize = 'HEIGHT';

    if (style.color) {
        const { r, g, b, a } = parseColor(style.color);
        node.fills = [{ type: 'SOLID', color: { r, g, b }, opacity: a }];
    }

    if (style.textAlign === 'center') node.textAlignHorizontal = 'CENTER';
    else if (style.textAlign === 'right') node.textAlignHorizontal = 'RIGHT';
    else if (style.textAlign === 'justify') node.textAlignHorizontal = 'JUSTIFIED';

    if (style.lineHeight && style.lineHeight !== 'normal') {
        const lh = parseFloat(style.lineHeight);
        if (!isNaN(lh)) {
            node.lineHeight = { value: lh, unit: 'PIXELS' };
        }
    }

    return node;
}

async function createImageNode(data: any): Promise<RectangleNode> {
    const { imageSrc, style, name } = data;
    const node = figma.createRectangle();
    node.name = getSemanticName(data);

    if (style.width) node.resize(style.width, style.height || 100);

    if (imageSrc) {
        try {
            const image = await figma.createImageAsync(imageSrc);
            node.fills = [{ type: 'IMAGE', scaleMode: 'FILL', imageHash: image.hash }];
        } catch (e) {
            console.error("Failed to load img src", e);
            node.fills = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }];
        }
    }

    return node;
}

function parseColor(color: string): { r: number, g: number, b: number, a: number } {
    if (!color) return { r: 0, g: 0, b: 0, a: 1 };

    if (color.startsWith('rgb')) {
        const match = color.match(/(\d+(\.\d+)?)/g);
        if (match && match.length >= 3) {
            const r = parseFloat(match[0]) / 255;
            const g = parseFloat(match[1]) / 255;
            const b = parseFloat(match[2]) / 255;
            const a = match.length >= 4 ? parseFloat(match[3]) : 1;
            return { r, g, b, a };
        }
    }

    if (color.startsWith('#')) {
        const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
        const hex = color.replace(shorthandRegex, (m, r, g, b) => {
            return r + r + g + g + b + b;
        });

        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16) / 255,
            g: parseInt(result[2], 16) / 255,
            b: parseInt(result[3], 16) / 255,
            a: 1
        } : { r: 0, g: 0, b: 0, a: 1 };
    }

    return { r: 0, g: 0, b: 0, a: 1 };
}

function detectLayoutMode(style: any, children: any[]): 'HORIZONTAL' | 'VERTICAL' | 'HORIZONTAL_REVERSE' | 'VERTICAL_REVERSE' | 'NONE' {
    const display = style.display;
    const flexDirection = style.flexDirection;

    // 1. Explicit Flexbox/Grid (Highest Priority)
    if (display === 'flex' || display === 'inline-flex') {
        if (flexDirection === 'row') return 'HORIZONTAL';
        if (flexDirection === 'column') return 'VERTICAL';
        if (flexDirection === 'row-reverse') return 'HORIZONTAL_REVERSE';
        if (flexDirection === 'column-reverse') return 'VERTICAL_REVERSE';
        return 'HORIZONTAL'; // Flex default
    }

    // 2. Visual Analysis for ambiguous cases (inline-block, grid, etc.)
    if (children.length >= 2) {
        let horizontalSignals = 0;
        let verticalSignals = 0;

        for (let i = 0; i < children.length - 1; i++) {
            const c1 = children[i].style;
            const c2 = children[i + 1].style;

            const dx = Math.abs(c1.x - c2.x);
            const dy = Math.abs(c1.y - c2.y);

            // Check for Overlap
            const overlapsY = Math.max(c1.y, c2.y) < Math.min(c1.y + c1.height, c2.y + c2.height);
            const overlapsX = Math.max(c1.x, c2.x) < Math.min(c1.x + c1.width, c2.x + c2.width);

            if (overlapsY && dx > dy) {
                horizontalSignals++;
            } else if (overlapsX && dy > dx) {
                verticalSignals++;
            } else if (dx > dy) {
                horizontalSignals++;
            } else {
                verticalSignals++;
            }
        }

        if (horizontalSignals > verticalSignals) return 'HORIZONTAL';
        if (verticalSignals > horizontalSignals) return 'VERTICAL';
    }

    // 3. Fallback to Block-level defaults
    const blockDisplays = ['block', 'list-item', 'section', 'header', 'footer', 'main', 'nav', 'article'];
    if (blockDisplays.includes(display)) {
        return 'VERTICAL';
    }

    return 'VERTICAL';
}

function getSemanticName(data: any): string {
    const { type, name, id, ariaLabel } = data;

    if (id) return `#${id}`;
    if (ariaLabel) return ariaLabel;

    if (name && name !== type) {
        // Filter out common utility classes
        const utilityPatterns = [
            /^max-w-/, /^mx-/, /^my-/, /^p[xy]-/, /^m[xy]-/,
            /^flex/, /^grid/, /^relative/, /^absolute/, /^fixed/,
            /^bg-/, /^text-/, /^border-/, /^rounded-/, /^shadow-/,
            /^w-/, /^h-/, /^top-/, /^left-/, /^right-/, /^bottom-/,
            /^z-/, /^opacity-/, /^overflow-/, /^cursor-/, /^select-/,
            /^pointer-/, /^whitespace-/, /^break-/, /^items-/, /^justify-/,
            /^self-/, /^order-/, /^grow-/, /^shrink-/, /^basis-/, /^gap-/,
            /^inset-/, /^tracking-/, /^leading-/, /^font-/, /^antialiased/,
            /^subpixel-/, /^italic/, /^not-italic/, /^uppercase/, /^lowercase/,
            /^capitalize/, /^normal-case/, /^underline/, /^line-through/, /^no-underline/
        ];

        const classes = name.split(/\s+/).filter((c: string) => {
            if (!c) return false;
            return !utilityPatterns.some(pattern => pattern.test(c));
        });

        if (classes.length > 0) return classes[0];
    }

    // Fallback to capitalized tag name
    return type.charAt(0).toUpperCase() + type.slice(1);
}
