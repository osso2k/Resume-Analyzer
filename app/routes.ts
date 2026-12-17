import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [index("routes/home.tsx"), route('/review','routes/review.tsx'),
    route('/upload','routes/upload.tsx' ),
    route('/history', 'routes/history.tsx'),
    route('/pricing', 'routes/pricing.tsx'),
    route('/api/review-access', 'routes/api.review-access.ts'),
    route('/.well-known/appspecific/com.chrome.devtools.json', 'routes/devtools-metadata.ts'),
    route('/overview/:id',"routes/overview.tsx"),
    route('/auth', 'routes/auth.tsx'),
    route('/auth/callback', 'routes/auth.callback.ts'),
    route('/api/analyze', 'routes/api.analyze.ts')
] satisfies RouteConfig;
