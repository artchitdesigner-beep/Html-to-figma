export function figmaToHtml(node: SceneNode): string {
    let html = '';
    let css = '';

    function processNode(node: SceneNode, indent: number = 0): string {
        const spaces = ' '.repeat(indent);
        let nodeHtml = '';
        let style = '';

        // Extract Styles
        if ('layoutMode' in node) {
            if (node.layoutMode === 'HORIZONTAL') {
                style += `display: flex; flex-direction: row; `;
            } else if (node.layoutMode === 'VERTICAL') {
                style += `display: flex; flex-direction: column; `;
            }

            if (node.itemSpacing) style += `gap: ${node.itemSpacing}px; `;
            if (node.paddingLeft) style += `padding: ${node.paddingTop}px ${node.paddingRight}px ${node.paddingBottom}px ${node.paddingLeft}px; `;

            if (node.primaryAxisAlignItems === 'SPACE_BETWEEN') style += `justify-content: space-between; `;
            else if (node.primaryAxisAlignItems === 'CENTER') style += `justify-content: center; `;

            if (node.counterAxisAlignItems === 'CENTER') style += `align-items: center; `;
        }

        if ('fills' in node && Array.isArray(node.fills)) {
            const fill = node.fills[0];
            if (fill && fill.type === 'SOLID') {
                const { r, g, b } = fill.color;
                style += `background-color: rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}); `;
            }
        }

        if ('cornerRadius' in node && typeof node.cornerRadius === 'number') {
            style += `border-radius: ${node.cornerRadius}px; `;
        }

        if ('width' in node) style += `width: ${node.width}px; `;
        if ('height' in node) style += `height: ${node.height}px; `;

        // Generate HTML
        if (node.type === 'TEXT') {
            const textNode = node as TextNode;
            // Basic font styles
            if (typeof textNode.fontSize === 'number') style += `font-size: ${textNode.fontSize}px; `;
            // Note: Retrieving full text content. 
            // In a real app, we'd handle mixed styles.
            nodeHtml = `${spaces}<div style="${style}">${textNode.characters}</div>\n`;
        } else if (node.type === 'FRAME' || node.type === 'RECTANGLE' || node.type === 'INSTANCE' || node.type === 'COMPONENT') {
            nodeHtml += `${spaces}<div class="${node.name.replace(/\s+/g, '-')}" style="${style}">\n`;

            if ('children' in node) {
                for (const child of node.children) {
                    nodeHtml += processNode(child, indent + 2);
                }
            }

            nodeHtml += `${spaces}</div>\n`;
        }

        return nodeHtml;
    }

    return processNode(node);
}
