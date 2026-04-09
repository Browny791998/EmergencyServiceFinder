# Emergency Services Finder

A full-stack web application for finding nearby emergency services (hospitals, police stations, fire departments) using geolocation. Built with Next.js, GraphQL, Apollo, MongoDB, and Leaflet maps.

## Features

- **Geolocation-based Search**: Find emergency services near your current location
- **Interactive Map**: View service locations on an interactive map using Leaflet
- **Service Categories**: Filter by hospitals, police stations, or fire departments
- **Reviews & Ratings**: Users can rate and review services
- **Authentication**: User authentication with NextAuth
- **Responsive Design**: Mobile-friendly UI built with Tailwind CSS

## Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org) (App Router)
- **API**: [Apollo Server](https://www.apollographql.com/docs/apollo-server/) with GraphQL
- **Client**: [Apollo Client](https://www.apollographql.com/docs/react/) for data fetching
- **Database**: MongoDB with Mongoose ODM
- **Maps**: [Leaflet](https://leafletjs.com/) + [React-Leaflet](https://react-leaflet.js.org/)
- **Auth**: [NextAuth.js](https://next-auth.js.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Font**: Geist (Next.js font optimization)

## Project Structure

```
├── app/                    # Next.js App Router
│   ├── api/graphql/        # Apollo Server API route
│   ├── globals.css         # Global styles
│   ├── layout.tsx          # Root layout with Apollo Provider
│   └── page.tsx            # Home page
├── components/             # React components
│   ├── ApolloProvider.tsx  # Apollo Client provider wrapper
│   └── ...
├── lib/                    # Utility functions & configs
│   ├── apolloClient.ts     # Apollo Client factory
│   ├── apollo-client.ts    # Alias export
│   ├── mongodb.ts          # MongoDB connection
│   ├── resolvers.ts        # GraphQL resolvers
│   └── schema.ts           # GraphQL type definitions
├── models/                 # Mongoose models
│   ├── Service.ts          # Service model
│   └── Review.ts           # Review model
├── scripts/                # Utility scripts
│   └── seed.ts             # Database seeding script
└── ...
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Set up environment variables:

Create a `.env.local` file in the root directory:

```env
MONGODB_URI=your_mongodb_connection_string
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000
```

3. Seed the database with sample data:

```bash
npm run seed
```

4. Run the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed database with sample data |

## GraphQL Schema Overview

### Types

- **Service**: Emergency service with location, contact info, status
- **Review**: User rating and comment for a service
- **Location**: GeoJSON coordinates

### Queries

- `nearbyServices(lat, lng, maxDistance, type)`: Find services near a location
- `getService(id)`: Get a single service by ID
- `searchServices(keyword)`: Search services by name/address/category

### Mutations

- `addService(input)`: Add a new service (requires auth)
- `addReview(serviceId, rating, comment)`: Add a review (requires auth)

## Architecture

### Server Components (App Router)
- `layout.tsx`: Server component wrapping Apollo Client Provider
- Pages use server-side rendering where possible

### Client Components
- `ApolloProvider.tsx`: Client component providing GraphQL context
- `apolloClient.ts`: Client-side Apollo Client configuration
- Map components using Leaflet (browser-only)

### Data Flow
```
Client Component → Apollo Client → Next.js API Route → Apollo Server → MongoDB
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production

```env
MONGODB_URI=your_production_mongodb_uri
NEXTAUTH_SECRET=your_production_secret
NEXTAUTH_URL=https://your-domain.com
```

## License

MIT License - feel free to use this project for personal or commercial purposes.
