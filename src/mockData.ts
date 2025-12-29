export const mockHtmlData = {
    type: 'div',
    name: 'Container',
    style: {
        display: 'flex',
        flexDirection: 'column',
        width: 1200,
        height: 800,
        backgroundColor: '#ffffff',
        padding: 40,
        gap: 20
    },
    children: [
        {
            type: 'div',
            name: 'Header',
            style: {
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                width: 1120,
                height: 60,
                alignItems: 'center'
            },
            children: [
                {
                    type: 'text',
                    name: 'Logo',
                    text: 'BrandLogo',
                    style: {
                        fontSize: 24,
                        fontWeight: 'bold',
                        color: '#000000'
                    }
                },
                {
                    type: 'div',
                    name: 'Nav',
                    style: {
                        display: 'flex',
                        flexDirection: 'row',
                        gap: 20
                    },
                    children: [
                        { type: 'text', name: 'Link', text: 'Home', style: { fontSize: 16, color: '#333' } },
                        { type: 'text', name: 'Link', text: 'About', style: { fontSize: 16, color: '#333' } },
                        { type: 'text', name: 'Link', text: 'Contact', style: { fontSize: 16, color: '#333' } }
                    ]
                }
            ]
        },
        {
            type: 'div',
            name: 'Hero Section',
            style: {
                display: 'flex',
                flexDirection: 'row',
                width: 1120,
                height: 400,
                backgroundColor: '#f5f5f7',
                borderRadius: 12,
                padding: 40,
                alignItems: 'center',
                gap: 40
            },
            children: [
                {
                    type: 'div',
                    name: 'Content',
                    style: {
                        display: 'flex',
                        flexDirection: 'column',
                        width: 500,
                        gap: 16
                    },
                    children: [
                        {
                            type: 'text',
                            name: 'Headline',
                            text: 'Build faster with Auto Layout',
                            style: {
                                fontSize: 48,
                                fontWeight: 'bold',
                                color: '#111'
                            }
                        },
                        {
                            type: 'text',
                            name: 'Subhead',
                            text: 'Automatically convert your HTML to Figma designs with full Auto Layout support.',
                            style: {
                                fontSize: 18,
                                color: '#555',
                                lineHeight: 1.5
                            }
                        },
                        {
                            type: 'div',
                            name: 'Button',
                            style: {
                                display: 'flex',
                                width: 160,
                                height: 48,
                                backgroundColor: '#007AFF',
                                borderRadius: 8,
                                justifyContent: 'center',
                                alignItems: 'center'
                            },
                            children: [
                                {
                                    type: 'text',
                                    name: 'Button Text',
                                    text: 'Get Started',
                                    style: {
                                        fontSize: 16,
                                        fontWeight: '600',
                                        color: '#ffffff'
                                    }
                                }
                            ]
                        }
                    ]
                },
                {
                    type: 'rect', // Placeholder for image
                    name: 'Hero Image',
                    style: {
                        width: 500,
                        height: 300,
                        backgroundColor: '#ddd',
                        borderRadius: 8
                    }
                }
            ]
        }
    ]
};
