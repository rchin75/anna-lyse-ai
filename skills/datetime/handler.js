const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export async function run(args) {

    const today = new Date();
    const formattedDate = 'Y-m-d'
        .replace('Y', today.getFullYear())
        .replace('m', today.getMonth()+1)
        .replace('d', today.getDate());
    const formattedTime = today.toLocaleTimeString();
    const day = days[today.getDay()];

    // fake API example
    let datetime = `date (year-month-day): ${formattedDate} , local time: ${formattedTime}`;
    datetime += `, day of the week: ${day}`;

    //console.log("DATETIME: " + datetime);

    return datetime;
}