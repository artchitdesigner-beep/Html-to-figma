import { mockHtmlData } from './mockData';
import { createFigmaNodes } from './htmlToFigma';
import { figmaToHtml } from './figmaToHtml';

figma.showUI(__html__, { width: 400, height: 600 });

figma.ui.onmessage = async (msg) => {
    if (msg.type === 'import-url') {
        const { url, useAutoLayout } = msg;
        console.log(`Importing ${url} with Auto Layout: ${useAutoLayout}`);

        // In a real app, we would fetch data here.
        // For this demo, we use mock data.
        const data = mockHtmlData;

        const nodes = await createFigmaNodes(data, useAutoLayout);

        if (nodes) {
            figma.currentPage.selection = [nodes];
            figma.viewport.scrollAndZoomIntoView([nodes]);
        }

        figma.notify('Imported Mock Data successfully!');
    }
    else if (msg.type === 'import-html') {
        const { data, useAutoLayout } = msg;
        console.log('Importing HTML data', data);

        try {
            const nodes = await createFigmaNodes(data, useAutoLayout);
            if (nodes) {
                figma.currentPage.selection = [nodes];
                figma.viewport.scrollAndZoomIntoView([nodes]);
                figma.notify('Imported HTML successfully!');
            } else {
                figma.notify('Failed to create nodes: No data returned.');
            }
        } catch (e: any) {
            console.error('Import HTML Error:', e);
            figma.notify('Error importing HTML: ' + e.message);
        }
    }
    else if (msg.type === 'generate-code') {
        const selection = figma.currentPage.selection;
        if (selection.length > 0) {
            const code = figmaToHtml(selection[0]);
            figma.ui.postMessage({ type: 'code-generated', code });
            figma.notify('Code generated!');
        } else {
            figma.notify('Please select a frame to generate code.');
        }
    }
    else if (msg.type === 'cancel') {
        figma.closePlugin();
    }
};
