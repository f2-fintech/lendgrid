import { gqlFetch } from './http-client'
import {
  CustomerBirthdaysResponse,
  MarkBirthdayWishedInput,
  MarkBirthdayWishedResponse,
} from './api-types'

export const birthdaysApi = {
  getCustomerBirthdays: (month?: number, year?: number) =>
    gqlFetch<{ getCustomerBirthdays: CustomerBirthdaysResponse }>({
      query: `
        query GetCustomerBirthdays($month: Int, $year: Int) {
          getCustomerBirthdays(month: $month, year: $year) {
            success
            message
            summary {
              todayCount
              upcomingCount
              missedCount
              wishedCount
              totalCount
            }
            data {
              customerId
              name
              email
              contact
              normalizedPhone
              dob
              wishYear
              ageTurning
              daysUntilBirthday
              bucket
              isThisMonth
              companyId
              applicationCount
              isWished
              wishedAt
              lastWishedMessage
            }
          }
        }
      `,
      variables: month && year ? { month, year } : undefined,
    }).then((res) => res.getCustomerBirthdays),

  markBirthdayWished: (input: MarkBirthdayWishedInput) =>
    gqlFetch<{ markBirthdayWished: MarkBirthdayWishedResponse }>({
      query: `
        mutation MarkBirthdayWished($input: MarkBirthdayWishedInput!) {
          markBirthdayWished(input: $input) {
            success
            message
            customerId
            wishYear
            wishedAt
          }
        }
      `,
      variables: { input },
    }).then((res) => res.markBirthdayWished),
}
