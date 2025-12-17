// src/components/RankedQuestionsPrintView.jsx
import React from 'react';

// Define styles in a more organized way
const styles = {
  container: {
    fontFamily: 'Arial, Helvetica, sans-serif',
    color: '#333333', // Default text color
    padding: '20mm', // Standard A4 page margins
    lineHeight: '1.5', // Default line height
  },
  mainTitle: {
    fontSize: '22px', // Slightly reduced for balance
    fontWeight: 'bold',
    color: '#004080', // A professional, darker blue
    textAlign: 'center',
    marginBottom: '35px', // More space after title
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  noQuestionsContainer: { // Styles for the "no questions" message
    padding: '20mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
  },
  noQuestionsTitle: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#004080',
    textAlign: 'center',
    marginBottom: '20px',
    textTransform: 'uppercase',
  },
  noQuestionsText: {
    textAlign: 'center',
    fontSize: '16px',
    color: '#555555',
  },
  questionBlock: {
    marginBottom: '30px',
    pageBreakInside: 'avoid',
  },
  questionBlockWithBorder: { // For subsequent questions
    borderTop: '1px solid #D1D5DB', // Lighter, subtle separator line
    paddingTop: '30px',
    marginTop: '30px', // Ensure margin and padding work together
  },
  questionNumber: { // Style for "Question X:"
    fontSize: '18px',
    fontWeight: 'bold', // Make it stand out
    color: '#111827', // Very dark gray, almost black
    marginBottom: '8px', // Space between "Question X:" and the text
  },
  questionTextContent: { // Style for the actual question text
    fontSize: '15px',
    color: '#374151', // Dark gray for content
    lineHeight: '1.6',
    marginBottom: '20px', // Space after question text, before answers
    textAlign: 'justify', // Justify for a block look, common in formal docs
  },
  answersContainer: {
    marginLeft: '5px', // Slight indent for all answers
    marginTop: '10px',
  },
  answerItem: {
    marginBottom: '18px',
    padding: '12px',
    border: '1px solid #E5E7EB', // Light border around each answer
    borderRadius: '4px', // Slightly rounded corners
    backgroundColor: '#F9FAFB', // Very light gray background for answer item
  },
  answerRank: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#005A9C', // A clear, professional blue for rank
    marginBottom: '6px',
  },
  answerText: {
    fontSize: '13px',
    lineHeight: '1.7',
    color: '#4B5563', // Readable gray for answer text
    whiteSpace: 'pre-line', // Preserve line breaks
    textAlign: 'justify',
  }
};

const RankedQuestionsPrintView = React.forwardRef(({ rankedQuestionsData }, ref) => {
  if (!rankedQuestionsData || rankedQuestionsData.length === 0) {
    return (
      <div ref={ref} style={styles.noQuestionsContainer}>
        <h1 style={styles.noQuestionsTitle}>Ranked Questions Report</h1>
        <p style={styles.noQuestionsText}>No questions have been ranked yet.</p>
      </div>
    );
  }

  return (
    <div ref={ref} style={styles.container}>
      <h1 style={styles.mainTitle}>
        Ranked Questions Report
      </h1>
      {rankedQuestionsData.map((question, index) => (
        <div 
          key={question.id} 
          style={index > 0 ? { ...styles.questionBlock, ...styles.questionBlockWithBorder } : styles.questionBlock}
        >
          <div style={styles.questionNumber}>
            Question {question.id.replace('q', '')}
          </div>
          <p style={styles.questionTextContent}>{question.questionText}</p>
          
          <div style={styles.answersContainer}>
            {question.answers
              .slice() 
              .sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity))
              .map((answer) => (
              <div key={answer.id} style={styles.answerItem}>
                <div style={styles.answerRank}>
                  Rank: {answer.rank || 'N/A'}
                </div>
                <p style={styles.answerText}>{answer.text}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
});

export default RankedQuestionsPrintView;