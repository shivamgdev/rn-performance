import { gql } from "@apollo/client";

export const CHARACTERS = gql`
  query Characters($page: Int, $filter: FilterCharacter) {
    characters(page: $page, filter: $filter) {
      info {
        next
      }
      results {
        id
        name
        image
        species
        status
      }
    }
  }
`;

export const CHARACTER = gql`
  query Character($id: ID!) {
    character(id: $id) {
      id
      name
      image
      species
      status
      gender
      origin {
        name
      }
      location {
        name
      }
    }
  }
`;
