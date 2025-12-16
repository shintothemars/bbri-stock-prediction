import React, { useState } from 'react';
import axios from 'axios';
import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './App.css';

function App() {
  const [day, setDay] = useState(new Date().getDate());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [predictionDays, setPredictionDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [chartView, setChartView] = useState('daily'); // daily, monthly, yearly

  const handlePredict = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

    try {
      const response = await axios.post(`${API_URL}/predict/`, {
        day: parseInt(day),
        month: parseInt(month),
        year: parseInt(year),
        prediction_days: parseInt(predictionDays)
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const getMonthName = (m) => {
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return months[m - 1];
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const prepareChartData = () => {
    if (!result || !result.chart_data) return [];

    const historical = result.chart_data.historical;
    const predictions = result.chart_data.predictions;

    let data = [];

    // Add historical data
    historical.dates.forEach((date, idx) => {
      data.push({
        date: date,
        historical: historical.prices[idx],
        prediction: null,
        predictionLower: null,
        predictionUpper: null
      });
    });

    // Add prediction data with ranges
    predictions.dates.forEach((date, idx) => {
      data.push({
        date: date,
        historical: null,
        prediction: predictions.prices[idx],
        predictionLower: predictions.prices_lower[idx],
        predictionUpper: predictions.prices_upper[idx]
      });
    });

    // Apply view filter
    if (chartView === 'monthly') {
      // Group by month - take last day of each month
      const monthlyData = {};
      data.forEach(item => {
        const monthKey = item.date.substring(0, 7); // YYYY-MM
        monthlyData[monthKey] = item;
      });
      return Object.values(monthlyData);
    } else if (chartView === 'yearly') {
      // Group by year - take last day of each year
      const yearlyData = {};
      data.forEach(item => {
        const yearKey = item.date.substring(0, 4); // YYYY
        yearlyData[yearKey] = item;
      });
      return Object.values(yearlyData);
    }

    return data; // daily view
  };

  return (
    <div className="App">
      <header className="header">
        <h1>📈 Prediksi Harga Saham BBRI</h1>
        <p className="model-name">Powered by Temporal Fusion Transformer (TFT)</p>
        <p className="model-subtitle">Deep Learning Model untuk Time Series Forecasting</p>
      </header>

      <div className="container">
        <div className="input-section">
          <h2>🗓️ Pilih Tanggal Prediksi</h2>

          <div className="date-inputs">
            <div className="input-group">
              <label>Tanggal</label>
              <select value={day} onChange={(e) => setDay(e.target.value)}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Bulan</label>
              <select value={month} onChange={(e) => setMonth(e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>{getMonthName(m)}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Tahun</label>
              <select value={year} onChange={(e) => setYear(e.target.value)}>
                {Array.from({ length: 10 }, (_, i) => 2020 + i).map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Prediksi (hari)</label>
              <input
                type="number"
                value={predictionDays}
                onChange={(e) => setPredictionDays(Math.max(1, Math.min(90, e.target.value)))}
                min="1"
                max="90"
              />
            </div>
          </div>

          <button
            className="predict-button"
            onClick={handlePredict}
            disabled={loading}
          >
            {loading ? '⏳ Memproses...' : '🚀 Prediksi Sekarang'}
          </button>

          <p className="date-preview">
            📅 Tanggal dipilih: <strong>{day} {getMonthName(month)} {year}</strong>
          </p>
        </div>

        {error && (
          <div className="error-box">
            ❌ {error}
          </div>
        )}

        {result && result.success && (
          <>
            {/* Results Section */}
            <div className="results-section">
              <h2>📊 Hasil Prediksi</h2>

              <div className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-icon">💰</div>
                  <div className="metric-content">
                    <div className="metric-label">Harga Saat Ini</div>
                    <div className="metric-value">
                      {formatPrice(result.predictions.current_price)}
                    </div>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-icon">🎯</div>
                  <div className="metric-content">
                    <div className="metric-label">Prediksi Akhir</div>
                    <div className="metric-value">
                      {formatPrice(result.predictions.predicted_price)}
                    </div>
                  </div>
                </div>

                <div className="metric-card">
                  <div className="metric-icon">
                    {result.predictions.trend === 'naik' ? '📈' : '📉'}
                  </div>
                  <div className="metric-content">
                    <div className="metric-label">Perubahan</div>
                    <div className={`metric-value ${result.predictions.trend}`}>
                      {result.predictions.change_percent.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="metric-card range-card">
                  <div className="metric-icon">📊</div>
                  <div className="metric-content">
                    <div className="metric-label">Rentang Prediksi (95% CI)</div>
                    <div className="range-values">
                      <div className="range-min">
                        <span className="range-label">Min:</span>
                        <span className="range-price">{formatPrice(result.predictions.predicted_min)}</span>
                      </div>
                      <div className="range-max">
                        <span className="range-label">Max:</span>
                        <span className="range-price">{formatPrice(result.predictions.predicted_max)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart Section */}
              <div className="chart-section">
                <div className="chart-header">
                  <h3>📈 Grafik Prediksi Harga</h3>
                  <div className="chart-controls">
                    <button
                      className={`chart-btn ${chartView === 'daily' ? 'active' : ''}`}
                      onClick={() => setChartView('daily')}
                    >
                      Harian
                    </button>
                    <button
                      className={`chart-btn ${chartView === 'monthly' ? 'active' : ''}`}
                      onClick={() => setChartView('monthly')}
                    >
                      Bulanan
                    </button>
                    <button
                      className={`chart-btn ${chartView === 'yearly' ? 'active' : ''}`}
                      onClick={() => setChartView('yearly')}
                    >
                      Tahunan
                    </button>
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={prepareChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      formatter={(value) => formatPrice(value)}
                      labelStyle={{ color: '#333' }}
                    />
                    <Legend />

                    {/* Shaded area for prediction range */}
                    <Area
                      type="monotone"
                      dataKey="predictionUpper"
                      stroke="none"
                      fill="#27ae60"
                      fillOpacity={0.1}
                      name="Batas Atas"
                    />
                    <Area
                      type="monotone"
                      dataKey="predictionLower"
                      stroke="none"
                      fill="#27ae60"
                      fillOpacity={0.1}
                      name="Batas Bawah"
                    />

                    <Line
                      type="monotone"
                      dataKey="historical"
                      stroke="#2E86DE"
                      strokeWidth={2}
                      name="Data Historis"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="prediction"
                      stroke="#27ae60"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      name="Prediksi TFT"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Prediction Table */}
              <div className="prediction-table-section">
                <h3>📋 Tabel Prediksi Harga Saham</h3>
                <div className="table-container">
                  <table className="prediction-table">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Tanggal</th>
                        <th>Harga Prediksi</th>
                        <th>Perubahan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.predictions.dates.map((date, idx) => {
                        const price = result.predictions.values[idx];
                        const prevPrice = idx === 0 ? result.predictions.current_price : result.predictions.values[idx - 1];
                        const change = ((price - prevPrice) / prevPrice * 100).toFixed(2);
                        const isPositive = change >= 0;

                        return (
                          <tr key={idx}>
                            <td>{idx + 1}</td>
                            <td>{new Date(date).toLocaleDateString('id-ID', {
                              weekday: 'short',
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}</td>
                            <td className="price-cell">{formatPrice(price)}</td>
                            <td className={isPositive ? 'change-positive' : 'change-negative'}>
                              {isPositive ? '▲' : '▼'} {Math.abs(change)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="message-box">
                <p>{result.message}</p>
                <p className="trend-info">
                  Tren: <strong>{result.predictions.trend === 'naik' ? '📈 Naik' : '📉 Turun'}</strong>
                </p>
              </div>

              <div className="disclaimer">
                <h3>⚠️ Disclaimer</h3>
                <p>
                  Prediksi ini menggunakan model Temporal Fusion Transformer (TFT) untuk referensi dan edukasi.
                  Bukan rekomendasi investasi. Selalu lakukan riset sendiri dan konsultasi dengan ahli keuangan sebelum berinvestasi.
                </p>
              </div>
            </div>

            {/* Model Information Section */}
            <div className="model-info-section">
              <h2>🤖 Tentang Model TFT</h2>
              <div className="model-description">
                <p>{result.model_info.description}</p>
              </div>

              <div className="model-features">
                <h3>✨ Fitur Utama:</h3>
                <ul>
                  {result.model_info.features.map((feature, idx) => (
                    <li key={idx}>{feature}</li>
                  ))}
                </ul>
              </div>

              <div className="model-accuracy">
                <h3>📊 Akurasi Model:</h3>
                <div className="accuracy-grid">
                  <div className="accuracy-card">
                    <div className="accuracy-label">RMSE</div>
                    <div className="accuracy-value">{result.model_info.accuracy.rmse.toFixed(2)}</div>
                    <div className="accuracy-desc">Root Mean Square Error</div>
                  </div>
                  <div className="accuracy-card">
                    <div className="accuracy-label">MAE</div>
                    <div className="accuracy-value">{result.model_info.accuracy.mae.toFixed(2)}</div>
                    <div className="accuracy-desc">Mean Absolute Error</div>
                  </div>
                  <div className="accuracy-card">
                    <div className="accuracy-label">MAPE</div>
                    <div className="accuracy-value">{result.model_info.accuracy.mape.toFixed(2)}%</div>
                    <div className="accuracy-desc">Mean Absolute % Error</div>
                  </div>
                  <div className="accuracy-card">
                    <div className="accuracy-label">R² Score</div>
                    <div className="accuracy-value">{result.model_info.accuracy.r2_score.toFixed(2)}</div>
                    <div className="accuracy-desc">Coefficient of Determination</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Team Members Section */}
        <div className="team-section">
          <h2>👥 Tim Pengembang</h2>
          <p className="team-subtitle">Dikembangkan oleh mahasiswa Business Intelligence</p>
          <div className="team-grid">
            <div className="team-card">
              <div className="team-icon">👨‍💻</div>
              <h3>Fariq Ahnaf Syahlan</h3>
              <p className="student-id">22670106</p>
              <div className="team-role">Developer</div>
            </div>
            <div className="team-card">
              <div className="team-icon">👩‍💻</div>
              <h3>Shinta Arum Imaniyah</h3>
              <p className="student-id">22670112</p>
              <div className="team-role">Developer</div>
            </div>
            <div className="team-card">
              <div className="team-icon">👩‍💻</div>
              <h3>Lucy Nurianti</h3>
              <p className="student-id">22670142</p>
              <div className="team-role">Developer</div>
            </div>
          </div>
          <div className="team-footer">
            <p>© 2025 BBRI Stock Prediction | Business Intelligence Project</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;