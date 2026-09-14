/* eslint-disable */
import { showAlert } from './alerts';

export const bookTour = async tourId => {
  try {
    // 1) Get checkout session from API
    const res = await fetch(`/api/v1/bookings/checkout-session/${tourId}`);
    if (!res.ok) throw new Error('Could not create checkout session');

    const data = await res.json();

    // 2) Redirect to the hosted Checkout page
    window.location.assign(data.session.url);
  } catch (err) {
    console.log(err);
    showAlert('error', err);
  }
};
