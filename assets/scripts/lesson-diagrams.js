/* Each row describes one weekly visual: title, three ordered nodes, and a check. */
(() => {
  'use strict';
  const flows = {
    introduction: [
      ['Turn sales records into evidence', ['Kiosk records', '2 notebooks × ₦1,500 and 3 pens × ₦500'], ['Calculate', '₦3,000 in notebooks and ₦1,500 in pens'], ['Explain', '₦4,500 in total revenue'], 'You need cost data before you can compare profit.'],
      ['Read a row before calculating', ['A sales line', 'Date, product, quantity, unit price'], ['Assign types', 'Date, text, whole number, currency'], ['Define the grain', 'One row per product sold on an order'], 'Two rows can share an order ID when an order contains two products.'],
      ['Follow the key between tables', ['Sale line', 'Order 101 refers to Product P01'], ['Product lookup', 'P01 occurs once and maps to Stationery'], ['Joined result', 'The sale line gains its category'], 'The lookup key should be unique before you join.'],
      ['Keep a record of corrections', ['Raw kiosk sales', 'Two copies of a confirmed notebook sale'], ['Keep one copy', 'Log the removed duplicate'], ['Reconcile', '₦7,500 → ₦4,500'], 'Repeated products can be valid sales. Check the business key.'],
      ['Build revenue from line values', ['Notebooks', '2 × ₦1,500 = ₦3,000'], ['Pens', '3 × ₦500 = ₦1,500'], ['Total revenue', '₦3,000 + ₦1,500 = ₦4,500'], 'If one additional notebook sells, the total rises to ₦6,000.'],
      ['Keep the raw file and repeat the steps', ['Raw snapshot', 'Preserve the original rows'], ['Apply recorded rules', 'Fix types, flag nulls, filter by a defined rule'], ['Verified output', 'Save the cleaned table and reconcile totals'], 'A second analyst should be able to reproduce the output.'],
      ['Match the visual to the question', ['Change over time', 'Put the dates in order'], ['Choose a line chart', 'Use dates on the horizontal axis'], ['Read the result', 'Separate trends from single spikes'], 'Use bars for category comparisons such as notebooks versus pens.'],
      ['Connect a dashboard KPI to its source', ['Decision', 'Which product should we investigate?'], ['Define revenue', 'Sum quantity × unit price for the chosen period'], ['Build the view', 'Show the KPI and revenue by product'], 'Label the period, units, and exclusions on the dashboard.'],
      ['Write a briefing from verified numbers', ['Observation', 'Notebooks generated two-thirds of kiosk revenue'], ['Evidence', '₦3,000 of the reconciled ₦4,500'], ['Recommendation', 'Get costs before changing stock levels'], 'Keep limitations next to the claim they qualify.'],
      ['Take the capstone from question to recommendation', ['Frame the decision', 'Pick a metric and time period'], ['Keep the evidence', 'Cleaned table, KPI checks and two charts'], ['Present the finding', 'Executive brief with a limitation and next action'], 'Make every claim traceable to a verified output.']
    ],
    excel: [
      ['Find your way around the workbook', ['Worksheet tab', 'Open the sheet you want to edit'], ['Name Box', 'Type B3 to go to column B, row 3'], ['Formula bar', 'Inspect or edit the selected cell'], 'Use the detailed interface guide to locate these controls.'],
      ['Keep data organised when sorting', ['Raw grid', 'One header row and consistent types'], ['Turn it into a Table', 'Select the full range'], ['Filter or sort', 'Keep all fields from each row together'], 'Sorting a single column can detach values from their records.'],
      ['Copy a formula without moving its fixed input', ['First row', 'B2 contains a line value; F1 holds the rate'], ['Use B2 × $F$1', 'B2 moves; the rate stays fixed'], ['Fill down', 'The next row uses B3 × $F$1'], 'Inspect the second formula before filling the whole column.'],
      ['Clean the value before matching it', ['Original value', '“ north ” includes extra spaces'], ['Trim and standardise', 'Apply one naming convention'], ['Checked value', '“North” matches the lookup key'], 'Keep the original column until you verify the transformation.'],
      ['Count and sum rows that meet a rule', ['Three rows', 'Paid ₦100, paid ₦150, cancelled ₦200'], ['Filter to paid', 'Two records meet the condition'], ['SUMIFS / COUNTIFS', '₦250 revenue and 2 orders'], 'Calculate the two paid rows manually before trusting the formula.'],
      ['Build a PivotTable from sales rows', ['Source rows', 'East ₦100, East ₦150, West ₦300'], ['PivotTable fields', 'Region → Rows. Revenue → Values (Sum)'], ['Subtotals', 'East ₦250 and West ₦300'], 'Filter to East to see ₦250. Compare it with SUMIFS using the same filter.'],
      ['Show a clear category comparison', ['Source summary', 'East ₦250 and West ₦300'], ['Build a bar chart', 'Use regions as labels and revenue as values'], ['Interpret', 'West is ₦50 higher'], 'Use a zero baseline for bars and label the currency.'],
      ['Wire one filter to the dashboard', ['Source Table', 'Rows that feed the KPIs and PivotTables'], ['Region slicer', 'Select East'], ['Dashboard', 'The KPI, chart and detail agree'], 'Clear the slicer and reconcile to the unfiltered total.'],
      ['Explain the variance with a calculation', ['Target', '₦500'], ['Actual', '₦450'], ['Variance', '₦50 below target, or 10% under'], 'The numbers describe the gap. Investigate its cause separately.'],
      ['Make an Excel report someone can verify', ['Raw Data', 'Original table and documented exclusions'], ['Analysis and Checks', 'Formulas, PivotTables and independent totals'], ['Dashboard and brief', 'Filters, screenshots and decisions'], 'A reviewer should be able to trace one KPI back to its source rows.']
    ],
    sql: [
      ['Find the table and inspect a few rows', ['Schema', 'Find orders and identify order_id'], ['Read-only query', 'Select a few named columns'], ['Result grid', 'Check that each row represents one order'], 'Use the schema supplied by the current dataset or editor.'],
      ['Predict what a SELECT returns', ['Projection', 'Return only order_id and amount'], ['Filter and sort', 'Keep the required records and order them by amount'], ['Limit', 'Return the first five rows after sorting'], 'Add a tie-breaker when equal amounts need predictable ordering.'],
      ['Collapse many rows into one row per group', ['East rows', '₦100 and ₦150'], ['GROUP BY region', 'Sum the amount in each region'], ['East result', 'One row with ₦250'], 'The output grain is one row per region.'],
      ['Why a join can double an order total', ['One order', 'Order 101 has an order total of ₦100'], ['Two matches', 'Order 101 matches item A and item B'], ['Inflated sum', '₦100 + ₦100 = ₦200 after the join'], 'Keep one row per order to recover ₦100. Compare 2 joined rows with 1 distinct order.'],
      ['Give unknown values an explicit rule', ['Status column', 'Completed, Cancelled and NULL'], ['CASE conditions', 'Classify missing status as Unknown'], ['Review the categories', 'Keep the Unknown count visible'], 'Check how NULL affects the denominator and which rows you include.'],
      ['Turn a working subquery into a named stage', ['Inner SELECT', 'Filter completed orders and group by region'], ['Name it with WITH', 'Call the result regional_totals'], ['Outer SELECT', 'Read and sort the grouped totals'], 'Run both versions and compare their rows and totals.'],
      ['Rank rows without collapsing them', ['Source rows', 'Orders by customer and date'], ['Window function', 'Partition by customer and order by date'], ['Output', 'Each order remains with its rank or prior value'], 'Choose a tie-breaker if two orders have the same date.'],
      ['Define the grain for dashboard data', ['Source orders', 'One row per order'], ['Group', 'Use month and region'], ['Output', 'One row per month and region'], 'Check this key is unique and grand totals reconcile.'],
      ['Optimise a query while preserving the result', ['Baseline query', 'Save row count, totals and plan'], ['Inspect the plan', 'Check filters and index use in the right environment'], ['Compare again', 'Verify the resulting rows and metrics'], 'A faster query is useful only if it still answers the same question.'],
      ['Hand off a verified reporting dataset', ['Inspect the schema', 'Document keys, grain and filters'], ['Save the read-only query', 'Export a dashboard-ready CSV'], ['Share the evidence', 'Column guide, checks and findings'], 'Include a separate reconciliation query and check the exported row count.']
    ],
    powerbi: [
      ['Find the main views in Power BI Desktop', ['Report view', 'Build and inspect the visuals'], ['Data view', 'Check values and column types'], ['Model view', 'Understand how tables connect'], 'Use the full-size interface guide to locate the view switcher.'],
      ['Check the import before building the report', ['CSV source', 'Bring the source into Power Query'], ['Profile it', 'Inspect types, errors and missing values'], ['Load', 'Refresh and compare output to the source'], 'Do a small data check while the cause of an error is easy to locate.'],
      ['Use a dimension to filter the fact rows', ['Region dimension', 'One row per region'], ['Relationship', 'Region key on the one side filters the fact table'], ['Sales fact', 'Many orders can share the same region'], 'Check the dimension key is unique and the fact grain is defined.'],
      ['See what a slicer changes in a measure', ['All sales', 'East ₦100 + ₦150; West ₦300'], ['Select East', 'The slicer limits the rows seen by SUM'], ['Measure result', '₦250 filtered; ₦550 with slicer cleared'], 'Select West next. The same measure should return ₦300.'],
      ['Make period comparisons with matching dates', ['Calendar', 'Link Date to the sales date'], ['Pick comparable periods', 'Compare full months or matched elapsed days'], ['Compare', 'May ₦100 versus April ₦80 → 25% higher'], 'If a month is incomplete, label it or match the elapsed days.'],
      ['Test advanced DAX under different filters', ['Visual selection', 'Select one region and date range'], ['Apply filter logic', 'CALCULATE changes the context as specified'], ['Check the result', 'Compare with a simple base measure'], 'Clear all slicers and test again to catch a filter that was unintentionally removed.'],
      ['Check how one visual affects another', ['Select a category', 'Click one bar in the category chart'], ['Edit interactions', 'Set the target visual to filter or highlight'], ['Review the report', 'Confirm the trend and cards change as intended'], 'Use labels and contrast so selections are understandable without relying on colour.'],
      ['Give each report area a purpose', ['Top row', 'Show decision-making KPIs'], ['Centre', 'Show the trend and largest category differences'], ['Filter area', 'Make the current selection obvious'], 'Verify totals under the default filters before presenting the page.'],
      ['Choose a report handover route', ['Desktop', 'Share PBIX, screenshots and measure definitions'], ['Service if available', 'Check report access and refresh ownership'], ['Reviewer check', 'Test one published or local total'], 'Include the refresh instructions whichever route you use.'],
      ['Package the model, measures and evidence', ['Model', 'Show sources, relationships and grain'], ['Report', 'Document visuals, filters and measure logic'], ['Handover', 'Provide results, reconciliation and limitations'], 'A Desktop submission can show the full workflow without a Service link.']
    ],
    python: [
      ['Read a Python expression in order', ['Inputs', 'quantity = 3 and unit_price = 1500'], ['Expression', 'quantity × unit_price'], ['Output', '4500'], 'Change quantity to 4 and predict the new value before running.'],
      ['Reuse the same calculation on different records', ['List of sales', 'Each dictionary stores quantity and price'], ['Function', 'Calculate a line total for one sale'], ['Loop', 'Apply it to every sale and add the results'], 'Test with one record before looping through the dataset.'],
      ['Inspect a CSV immediately after reading it', ['File', 'Confirm the path and header'], ['DataFrame', 'Load the CSV and check shape and data types'], ['Baseline', 'Record rows and representative values'], 'Verify that amounts parsed as numbers instead of text.'],
      ['Keep an auditable cleaning process', ['Raw DataFrame', 'Keep the original values available'], ['Cleaning rules', 'Check missing fields, duplicates and numeric conversion'], ['Clean result', 'Record row counts and exceptions'], 'Only remove records when the business rule justifies it.'],
      ['Calculate a KPI with filter and groupby', ['Rows', 'Include only eligible sales'], ['Group', 'Group the remaining records by region'], ['KPI table', 'Name and reconcile the revenue total'], 'Use a hand-worked region as an assertion or comparison.'],
      ['Validate a merge before trusting new columns', ['Sales', 'Multiple rows can share a product key'], ['Product lookup', 'Require one record per product key'], ['Merge result', 'Report unmatched keys and check row counts'], 'Inspect many-to-many matches before aggregating.'],
      ['Plot a trend from an ordered time series', ['Source dates', 'Parse dates and check for missing periods'], ['Monthly summary', 'Aggregate and sort chronologically'], ['Line chart', 'Label the metric and time range'], 'The chart describes change. Investigate explanations separately.'],
      ['Build a notebook report before adding UI', ['Run the pipeline', 'Clean and verify the dataset'], ['Create the outputs', 'Produce KPIs and two clearly labelled charts'], ['Explain', 'Add a short finding and its limitation'], 'Restart and run all cells. A Streamlit dashboard is an optional extension.'],
      ['Make report generation repeatable', ['New source file', 'Verify expected columns and dates'], ['Run the script', 'Generate the same named artifacts'], ['Review', 'Check totals before handing over the report'], 'If input validation fails, label or stop the affected output.'],
      ['Hand over reproducible analysis', ['Source and environment', 'Document inputs, packages and commands'], ['Runnable report', 'Include calculations, charts and checks'], ['Decision brief', 'State findings and evidence limits'], 'Test the run instructions from a clean session.']
    ],
    tableau: [
      ['Build the first view in Tableau', ['Data pane', 'Find the fields after connecting'], ['Rows and Columns', 'Place a category and a measure'], ['Marks card', 'Review colour, labels and tooltips'], 'Check that the chart aggregation matches the question.'],
      ['Read fields and relationships before plotting', ['Dimensions', 'Group by region or another category'], ['Measures', 'Summarise revenue or order count'], ['Relationships', 'Connect the tables using checked keys'], 'Check date types and table grain before combining sources.'],
      ['Use one visual to answer one question', ['Category comparison', 'Prepare one value per category'], ['Choose a bar chart', 'Sort categories by the metric'], ['Label', 'Show units and avoid crowded marks'], 'Use a line when the question is about time instead of categories.'],
      ['Make a KPI definition reproducible', ['Source rows', 'Verify the values and eligible records'], ['Calculated field', 'Write and name the business rule'], ['Worksheet result', 'Check values under the same filters'], 'Compare the aggregation with a hand-checked sample.'],
      ['Connect a parameter to the calculation', ['Parameter', 'Let the viewer choose a threshold'], ['Calculation', 'Compare each relevant value with that threshold'], ['View', 'Show which records meet the rule'], 'A parameter does nothing until a calculation or action uses it.'],
      ['See why a FIXED total can ignore a filter', ['East sales', 'January ₦100 and February ₦200'], ['FIXED by Region', 'East total is calculated at ₦300'], ['Filter to February', 'An ordinary dimension filter can leave the total at ₦300'], 'Make the filter a context filter and compare with an expected ₦200.'],
      ['Check a running total across visible months', ['East marks', 'January ₦100 and February ₦200'], ['Running sum', 'February reads ₦300'], ['Remove January', 'The visible running sum may now read ₦200'], 'Check the calculation direction and where the running total restarts.'],
      ['Arrange a dashboard for a clear reading order', ['KPI container', 'Put the decision metric first'], ['Evidence container', 'Place the trend and comparison charts next'], ['Actions', 'Test a selection and the effect on each target'], 'Check the layout at more than one screen size.'],
      ['Build a story from three verified views', ['Open with the question', 'State which decision is being made'], ['Show the evidence', 'Use a view and explain any caveat'], ['Close with the action', 'Recommend a next step'], 'A manager should understand each story point from its headline and chart.'],
      ['Hand over the Tableau story with evidence', ['Workbook', 'Include calculations, sources and definitions'], ['Dashboard and story', 'Provide an accessible file or permitted link'], ['Review material', 'Include checks, screenshots and recommendations'], 'Test slicers and actions with a sample before sharing.']
    ],
    powerquery: [
      ['Locate the source and Applied Steps', ['Get Data', 'Choose the source file'], ['Transform Data', 'Inspect the preview and Applied Steps'], ['Load or refresh', 'Check the resulting table'], 'Reopen Applied Steps to review the exact transformation order.'],
      ['Check the locale before changing types', ['Original value', '03/04/2026 is ambiguous as text'], ['Choose source locale', 'Interpret it using the source date convention'], ['Check the result', 'Confirm the month and day against a known row'], 'Use a known example before applying the rule to the full file.'],
      ['Handle errors, blanks and duplicates separately', ['Profile the table', 'Identify nulls, conversion errors and duplicates'], ['Apply separate rules', 'Record how and why each case is treated'], ['Review exceptions', 'Compare row counts and sample records'], 'Blank and invalid values may need different business decisions.'],
      ['Keep the original when splitting a field', ['Original text', 'Product-Region in a single field'], ['Split and standardise', 'Use a known delimiter, then trim resulting labels'], ['Validate', 'Compare valid rows and flag missing parts'], 'Check what happens if a row has more than one delimiter.'],
      ['Calculate a value for each row', ['Columns', 'Quantity and UnitPrice'], ['Custom column', 'Multiply the two source values'], ['Check', '2 × ₦1,500 should produce ₦3,000'], 'Confirm both input columns are numeric and test a missing quantity.'],
      ['Append monthly files by stacking rows', ['January and February', 'January has 2 orders; February has 3'], ['Append', 'Stack the rows using column names'], ['Five rows', 'One order table with the same fields'], 'If Region is missing from one file, flag the schema difference and reconcile both input counts.'],
      ['Merge a lookup by matching keys', ['Three orders', 'Region keys are E, W and X'], ['Region lookup', 'E → East; W → West. Left merge on Region key'], ['Three enriched rows', 'Two names matched; X stays unmatched'], 'Keep the January and February order rows. A lookup adds fields and can expose unmatched keys.'],
      ['Unpivot month columns into reporting rows', ['Wide layout', 'One region has Jan ₦100 and Feb ₦150'], ['Unpivot', 'Month becomes a field with a corresponding value'], ['Long layout', 'Two rows, one per region and month'], 'Total revenue remains ₦250 after reshaping.'],
      ['Refresh with one more month', ['Existing pipeline', 'Document the expected input columns'], ['Add a valid month', 'Refresh using the current query steps'], ['Check the output', 'New period appears and original totals still match'], 'Log schema errors and unmatched keys before sharing the result.'],
      ['Deliver a refreshable preparation pipeline', ['Inputs and checks', 'Inventory source files, schema and constraints'], ['Query project', 'Keep Applied Steps and report-ready output'], ['Handover', 'Record the refresh process and test results'], 'A reviewer should be able to add a valid file and reproduce the result.']
    ],
    statistics: [
      ['Define the question and the population first', ['Decision question', 'What experience are we trying to understand?'], ['Population and sample', 'Identify everyone of interest and who was measured'], ['Data type', 'Decide whether the variable is numerical or categorical'], 'Make the population and units clear before calculating anything.'],
      ['See which average resists an outlier', ['Values', '2, 3, 3, 4 and 18'], ['Mean', '30 ÷ 5 = 6'], ['Median and mode', 'The middle and most frequent value are both 3'], 'A very large value pulls the mean upward.'],
      ['Compare spread even when averages match', ['Group A', '9, 10, 11'], ['Group B', '5, 10, 15'], ['Interpretation', 'Both means are 10; group B is more spread out'], 'Use the same units and method when describing variation.'],
      ['Turn a set of numbers into a distribution', ['Observations', 'Start with the measured values'], ['Bins', 'Set boundaries and count values in each bin'], ['Histogram', 'Look at shape, concentration and outliers'], 'Change the bin width and see whether your interpretation still holds.'],
      ['Check who was missed by the sampling frame', ['Population', 'All customers in the chosen period'], ['Sampling frame', 'Only customers with an email address'], ['Risk', 'People without email cannot be represented'], 'More responses from the same frame do not fix the coverage problem.'],
      ['Use the right denominator for a conditional risk', ['200 orders', '50 express and 150 standard'], ['Express orders', '5 of 50 were late'], ['Conditional risk', 'Express late rate = 10%'], 'Use only express orders in the denominator for this question.'],
      ['Read a relationship without claiming a cause', ['Pair the values', 'Put spend and orders on a scatterplot'], ['Describe the pattern', 'Check direction, spread and unusual points'], ['Check other explanations', 'A season might influence both variables'], 'A correlation can motivate an investigation without proving an intervention will work.'],
      ['Read the uncertainty around an effect', ['Old checkout', '12% conversion'], ['New checkout', '15% conversion'], ['Estimated effect', '+3 percentage points, with an illustrative interval of 0.3 to 5.7'], 'Use the same unit for the estimate and its interval.'],
      ['Keep evidence and practical importance distinct', ['Estimated effect', 'New checkout gained 3 percentage points'], ['Statistical test', 'Illustrative two-sided p-value: 0.03 under the null model'], ['Business threshold', 'The team requires at least 4 percentage points'], 'A small p-value does not establish that the target was met.'],
      ['Write a defensible statistical recommendation', ['Question and sample', 'State the population and measurement method'], ['Analysis', 'Include effect, uncertainty and assumptions'], ['Management brief', 'Explain what the evidence supports'], 'Report one limitation and how it affects the next action.']
    ],
    ai: [
      ['Keep source evidence separate from AI output', ['Input', 'Use synthetic or approved anonymised data'], ['AI suggestion', 'Ask for a plan and assumptions'], ['Analyst check', 'Verify each claim with independent evidence'], 'A confident response is not evidence that its numbers are correct.'],
      ['Build a prompt with a verifiable outcome', ['Define the task', 'Describe the business question and metric'], ['Supply context', 'Name fields, filters and expected output'], ['Check the response', 'Look for invented values or missing assumptions'], 'Ask the model to point out missing information.'],
      ['Confirm an AI-drafted Excel formula', ['Rows', 'Completed values ₦100 and ₦150; Returned value ₦200'], ['Drafted SUMIFS', 'Filter on the Completed status'], ['Manual comparison', '₦250 in completed sales'], 'Change one status and predict the effect before rerunning the formula.'],
      ['Verify SQL suggested by AI', ['Prompt', 'Use orders and customers. Summarise Completed orders by segment'], ['Review the SQL', 'LEFT JOIN on customer_id. Confirm the customer key is unique'], ['Reconcile independently', 'Joined count and net revenue equal the source totals'], 'A query can run successfully and still duplicate revenue. Compare counts and totals before trusting it.'],
      ['Test an AI-suggested DAX measure with a slicer', ['Input sales', '₦550 total, including ₦250 from East'], ['Test Region slicer', 'Select East and note how the measure responds'], ['Independent result', 'The filter should produce ₦250'], 'If it stays ₦550, check whether the expression removes the region filter.'],
      ['Review generated pandas code with tests', ['Known sample', 'Know the row count and expected totals'], ['Run reviewed code', 'Inspect types and exceptions'], ['Assert', 'Check IDs, counts and totals independently'], 'An assertion should catch a deliberate error in the inputs or logic.'],
      ['Log exceptions before acting on them', ['Quality issues', 'Duplicate IDs, “ north ” and missing statuses'], ['Apply reviewed rules', 'Check grain, standardise labels, flag unknowns'], ['Audit log', 'Record actions, before-and-after counts and open issues'], 'Preserve the raw file and explain why each correction is justified.'],
      ['Rewrite a claim against verified data', ['Verified values', 'Revenue fell from ₦150,000 to ₦135,000'], ['Calculate', 'The observed decline is 10%'], ['Write the insight', 'State the decline and label hypotheses as unverified'], 'A claim about what caused the change requires separate evidence.'],
      ['Put a human approval gate before publication', ['Approved data', 'Check privacy, access and input definitions'], ['Assisted workflow', 'Keep a prompt and correction log'], ['Review and release', 'Reconcile figures and get sign-off'], 'Escalate unclear findings before publishing.'],
      ['Submit an AI-assisted result with a verification trail', ['Source to calculation', 'Explain the metrics and reproduce the totals'], ['AI assistance log', 'Show what was generated and what you corrected'], ['Executive report', 'Separate findings, hypotheses and limitations'], 'A reviewer can reproduce the result without relying on the AI response.']
    ]
  };

  /* Side-by-side checks are real HTML tables so text and values stay selectable. */
  const comparisons = {
    'excel:6': {
      title: 'Check the PivotTable against the source',
      columns: ['Region', 'Sales rows', 'Sum of Revenue'],
      rows: [['East', '₦100 + ₦150', '₦250'], ['West', '₦300', '₦300'], ['Grand total', 'All 3 rows', '₦550']]
    },
    'sql:4': {
      title: 'Order-level checks',
      columns: ['Measure', 'Before the join', 'After the join'],
      rows: [['Row count', '1', '2'], ['Distinct orders', '1', '1'], ['Sum of order totals', '₦100', '₦200 (inflated)']]
    },
    'powerbi:4': {
      title: 'The same measure under different filters',
      columns: ['Select', 'Rows used', 'Revenue'],
      rows: [['All regions', '3', '₦550'], ['East', '2', '₦250'], ['West', '1', '₦300']]
    },
    'powerquery:6': {
      title: 'What changes when you append',
      columns: ['Stage', 'Rows', 'Fields'],
      rows: [['January', '2', 'Order ID, date, region'], ['February', '3', 'Order ID, date, region'], ['Appended', '5', 'Order ID, date, region']]
    },
    'powerquery:7': {
      title: 'What changes when you merge',
      columns: ['Order', 'Region key', 'Name added'],
      rows: [['101', 'E', 'East'], ['102', 'W', 'West'], ['103', 'X', 'Unmatched']]
    },
    'ai:4': {
      title: 'Example of an independent comparison',
      columns: ['Check', 'Source query', 'AI query'],
      rows: [['Completed orders', '2', '4 (fails)'], ['Net revenue', '₦250', '₦500 (fails)'], ['After correcting the join', '2 orders · ₦250', '2 orders · ₦250']]
    }
  };

  window.DALP_LESSON_DIAGRAMS = {flows,comparisons};
})();
