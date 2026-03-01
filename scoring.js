function scoreLead(lead) {
  let score = 0;
  const weights = {
    website: 3, // Needs website most (your business opportunity)
    rating: 2, // Good rating indicates quality
    reviews: 1, // Some social proof
    address: 1, // Has physical location
    phone: 1, // Contactable
  };

  // No website? Big opportunity! (you can build them one)
  if (lead.website === "No Website" || !lead.website) {
    score += weights.website * 2;
  } else {
    // Has website but might need improvement
    score -= 1;
  }

  // Rating score (4.0-5.0 is sweet spot)
  if (lead.rating >= 4.5) score += weights.rating * 1.5;
  else if (lead.rating >= 4.0) score += weights.rating;
  else if (lead.rating >= 3.5) score += 1;

  // Reviews indicate active business
  if (lead.reviews >= 50) score += weights.reviews * 1.5;
  else if (lead.reviews >= 20) score += weights.reviews;
  else if (lead.reviews >= 5) score += 0.5;

  // Has complete info
  if (lead.address && lead.address.length > 5) score += weights.address;
  if (lead.phone && lead.phone.length > 5) score += weights.phone;

  return Math.min(10, Math.round(score * 10) / 10); // Cap at 10, round to 1 decimal
}

// Generate outreach message based on score
function generateOutreachMessage(lead) {
  if (lead.score >= 7) {
    return `High potential lead: ${lead.name} needs a website! They have ${lead.reviews} reviews and rating ${lead.rating}. Perfect for outreach.`;
  } else if (lead.score >= 4) {
    return `Medium potential: ${lead.name} - consider checking their current website for upgrade opportunities.`;
  } else {
    return `Low priority: ${lead.name} - might need more research.`;
  }
}

module.exports = { scoreLead, generateOutreachMessage };
