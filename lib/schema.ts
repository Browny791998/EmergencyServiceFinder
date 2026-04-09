import { gql } from "graphql-tag";

export const typeDefs = gql`
  type Coordinates {
    lng: Float!
    lat: Float!
  }

  type Location {
    type: String!
    coordinates: Coordinates!
  }

  type Review {
    id: ID!
    serviceId: ID!
    userId: ID!
    rating: Int!
    comment: String
    createdAt: String!
  }

  type Service {
    id: ID!
    name: String!
    type: ServiceType!
    phone: String!
    address: String!
    location: Location!
    isOpen24h: Boolean!
    status: ServiceStatus!
    category: String!
    reviews: [Review!]!
    createdAt: String!
    updatedAt: String!
  }

  enum ServiceType {
    hospital
    police
    fire
  }

  enum ServiceStatus {
    active
    inactive
    temporarily_closed
  }

  input ServiceInput {
    name: String!
    type: ServiceType!
    phone: String!
    address: String!
    lng: Float!
    lat: Float!
    isOpen24h: Boolean
    status: ServiceStatus
    category: String!
  }

  type Query {
    nearbyServices(
      lat: Float!
      lng: Float!
      maxDistance: Int
      type: ServiceType
    ): [Service!]!

    getService(id: ID!): Service

    searchServices(keyword: String!): [Service!]!

    getAllServices(type: ServiceType): [Service!]!
  }

  type Mutation {
    addService(input: ServiceInput!): Service!

    addReview(
      serviceId: ID!
      rating: Int!
      comment: String
    ): Review!
  }
`;
