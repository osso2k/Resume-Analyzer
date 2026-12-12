import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [index("routes/home.tsx"), route('/review','routes/review.tsx'),
    route('/upload','routes/upload.tsx' ),
    route('/overview/:id',"routes/overview.tsx"),
    route('/api/analyze', 'routes/api.analyze.ts')
] satisfies RouteConfig;
